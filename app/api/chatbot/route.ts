import { NextResponse } from "next/server";
import { z } from "zod";
import { AgenError, type KodeError } from "@/lib/agent/error";
import { aliranGemini, denganBatasWaktu, PESAN_KUNCI_SALAH } from "@/lib/agent/gemini";
import { pemakaianStok, pertanyaanMenunggu, semuaPekerjaan, semuaStok, transaksiRingkas } from "@/lib/data";
import { konteksAsisten } from "@/lib/domain/ringkasan";
import { hariIni } from "@/lib/domain/uang";

const PesanRiwayat = z.object({
  peran: z.enum(["pengguna", "asisten"]),
  teks: z.string().trim().min(1).max(6000),
});

const InputChatbot = z.object({
  pesan: z.string().trim().min(1).max(2000),
  halaman: z.string().trim().max(120).optional(),
  riwayat: z.array(PesanRiwayat).max(20).default([]),
});

// Jatah 25 detik hanya untuk menunggu potongan pertama; sisanya untuk jawaban yang sedang mengalir.
export const maxDuration = 60;
const JATAH_MS = 25_000;
const BATAS_DATA_MS = 8_000; // sisa ±17 detik tetap untuk Gemini

/** Teks persis dari spec asisten-ai: Pesan error yang jelas / Model cadangan dan batas waktu. */
const GALAT: Partial<Record<KodeError, { pesan: string; status: number }>> = {
  AI_BELUM_AKTIF: { pesan: "Fitur AI belum aktif. Isi GEMINI_API_KEY di pengaturan Secrets terlebih dahulu.", status: 501 },
  AI_SIBUK: { pesan: "Kuota AI sedang penuh atau server sibuk. Coba beberapa saat lagi.", status: 429 },
  AI_LAMBAT: { pesan: "Asisten AI sedang lambat merespons. Coba lagi sebentar lagi.", status: 504 },
};

function balasGalat(e: unknown) {
  if (e instanceof AgenError && e.message === PESAN_KUNCI_SALAH) {
    return NextResponse.json({ error: "GEMINI_API_KEY tidak valid. Periksa kembali kunci di pengaturan Secrets." }, { status: 403 });
  }
  const g = e instanceof AgenError ? GALAT[e.kode] : undefined;
  if (g) return NextResponse.json({ error: g.pesan }, { status: g.status });
  console.error("Chatbot AI gagal:", e);
  return NextResponse.json({ error: "Gagal menghubungi Asisten AI. Coba lagi sebentar lagi." }, { status: 500 });
}

const INSTRUKSI = `Kamu adalah Asisten AI ServisMate, rekan pembukuan untuk teknisi servis elektronik & rumah tangga di Indonesia.
Jawab pertanyaan teknisi tentang usahanya memakai RINGKASAN USAHA di bawah. Semua angka sudah dihitung oleh sistem.

Aturan jawaban:
1. Bahasa Indonesia sehari-hari yang ramah, jelas, dan langsung ke inti.
2. Tulis uang dalam format Rupiah seperti Rp150.000 atau -Rp30.000.
3. Pakai angka dari ringkasan apa adanya. Jangan menghitung ulang atau menjumlahkan sendiri. "Keuntungan bersih" = keuangan_seluruh_waktu.labaKas.
4. Ringkasan hanya memuat daftar terpenting (pekerjaan aktif, piutang terbesar, margin terendah, stok menipis). Jika teknisi menanyakan detail yang tidak ada, katakan terus terang dan sarankan membuka halaman Pekerjaan atau Riwayat.
5. "Ambil Pribadi" adalah uang usaha yang diambil pemilik: bukan biaya usaha dan tidak mengurangi laba. Tagihan = tarif jasa + harga spare part; piutang memakai sisa_tagihan.
6. Kamu hanya bisa membaca data. Jika diminta mencatat, mengubah, atau menghapus, jelaskan bahwa itu dilakukan lewat menu Catat atau halaman terkait.
7. Markdown ringan (bullet "-" dan **tebal** untuk angka/nama penting), sekitar 4–6 poin agar nyaman dibaca di HP.`;

export async function POST(req: Request) {
  const batasAkhir = Date.now() + JATAH_MS;
  const parsed = InputChatbot.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Pesan tidak valid atau terlalu panjang." }, { status: 400 });
  }
  const { pesan, halaman, riwayat } = parsed.data;

  // Tabel yang gagal atau lebih lambat dari BATAS_DATA_MS dianggap kosong, agar jatah AI tetap tersisa.
  const [jobs, tx, stok, tanya, pakai] = await Promise.allSettled([
    denganBatasWaktu(semuaPekerjaan(), BATAS_DATA_MS, "pekerjaan"),
    denganBatasWaktu(transaksiRingkas(), BATAS_DATA_MS, "transaksi"),
    denganBatasWaktu(semuaStok(), BATAS_DATA_MS, "stok"),
    denganBatasWaktu(pertanyaanMenunggu(), BATAS_DATA_MS, "pertanyaan"),
    denganBatasWaktu(pemakaianStok(), BATAS_DATA_MS, "pemakaian stok"),
  ]);
  const ambil = <T,>(r: PromiseSettledResult<T[]>): T[] => {
    if (r.status === "fulfilled") return r.value;
    console.warn("Data chatbot dilewati:", r.reason instanceof Error ? r.reason.message : r.reason);
    return [];
  };

  const konteks = konteksAsisten({
    jobs: ambil(jobs),
    transaksi: ambil(tx),
    stok: ambil(stok),
    pemakaian: ambil(pakai),
    pertanyaanMenunggu: ambil(tanya).length,
    hariIni: hariIni(),
  });
  const system = `${INSTRUKSI}\n\nHalaman yang sedang dibuka teknisi: ${halaman ?? "/"}\n\nRINGKASAN USAHA:\n${JSON.stringify(konteks)}`;
  const contents = [
    ...riwayat.map((m) => ({ role: m.peran === "pengguna" ? "user" : "model", parts: [{ text: m.teks }] })),
    { role: "user", parts: [{ text: pesan }] },
  ];

  let aliran: AsyncIterable<string>;
  try {
    aliran = await aliranGemini({ system, contents, batasAkhir });
  } catch (e) {
    return balasGalat(e);
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const potong of aliran) controller.enqueue(enc.encode(potong));
        controller.close();
      } catch (e) {
        console.error("Aliran chatbot terputus:", e);
        controller.error(e); // klien menampilkan "Jawaban terputus. Kirim ulang pertanyaanmu."
      }
    },
  });
  return new Response(stream, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
