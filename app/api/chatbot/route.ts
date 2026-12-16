import { ApiError, GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  kategoriKustom,
  pemakaianStok,
  pertanyaanMenunggu,
  semuaAturan,
  semuaPekerjaan,
  semuaStok,
  transaksi,
} from "@/lib/data";
import {
  hitungPeringatan,
  hitungRingkasanKeuntungan,
  pengeluaranPekerjaan,
  sisaTagihan,
  STATUS_AKTIF,
  untungPekerjaan,
} from "@/lib/domain/pekerjaan";
import { diambilPribadi, hariIni, rupiah } from "@/lib/domain/uang";
import { totalUtang } from "@/lib/domain/utang";

const PesanRiwayat = z.object({
  peran: z.enum(["pengguna", "asisten"]),
  teks: z.string().trim().min(1).max(6000),
});

const InputChatbot = z.object({
  pesan: z.string().trim().min(1).max(2000),
  halaman: z.string().trim().max(120).optional(),
  riwayat: z.array(PesanRiwayat).max(20).default([]),
});

export const maxDuration = 30;
// Semua panggilan AI berbagi satu jatah waktu agar selesai sebelum platform memutus di 30 detik (HTTP 504).
const JATAH_MS = 25_000;
const SISA_MINIMUM_MS = 3_000;

function infoErrorGemini(error: unknown) {
  const errObj = error as { status?: number; statusCode?: number; body?: unknown };
  const status = error instanceof ApiError ? error.status : (errObj?.status ?? errObj?.statusCode);
  const detail = `${typeof errObj?.body === "string" ? errObj.body : ""} ${error instanceof Error ? error.message : String(error ?? "")}`;
  return {
    authError: (status === 400 || status === 403) && /API.?key|PERMISSION_DENIED/i.test(detail),
    quotaError: status === 429 || /RESOURCE_EXHAUSTED/i.test(detail),
    modelError: status === 404 || /NOT_FOUND/i.test(detail),
  };
}

const KUNCI_TIDAK_VALID = { error: "GEMINI_API_KEY tidak valid. Periksa kembali kunci di pengaturan Secrets." };

export async function POST(req: Request) {
  const batasAkhir = Date.now() + JATAH_MS;
  const sisaWaktu = () => batasAkhir - Date.now();
  const body = await req.json().catch(() => null);
  const parsed = InputChatbot.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Pesan tidak valid atau terlalu panjang." }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Fitur AI belum aktif. Isi GEMINI_API_KEY di pengaturan Secrets terlebih dahulu." },
      { status: 501 },
    );
  }

  const { pesan, halaman, riwayat } = parsed.data;

  // Ambil konteks usaha di server; kegagalan satu tabel tidak menjatuhkan chatbot.
  const hasil = await Promise.allSettled([
    semuaPekerjaan(),
    transaksi({ batas: 200 }),
    semuaStok(),
    semuaAturan(),
    pertanyaanMenunggu(),
    kategoriKustom(),
    pemakaianStok(),
  ]);
  const ambil = <T,>(r: PromiseSettledResult<T[]>): T[] => (r.status === "fulfilled" ? r.value : []);
  const [jobs, tx, stok, aturan, pertanyaan, kustom, pakai] = [
    ambil(hasil[0]), ambil(hasil[1]), ambil(hasil[2]), ambil(hasil[3]), ambil(hasil[4]), ambil(hasil[5]), ambil(hasil[6]),
  ] as const;

  const hari = hariIni();
  const ringkasan = hitungRingkasanKeuntungan(jobs, tx, pakai);
  // Sama dengan beranda: piutang = sisa tagihan pekerjaan selesai (sudah dikurangi DP/cicilan).
  const belumDibayar = jobs
    .filter((j) => j.status === "selesai")
    .reduce((n, j) => n + Math.max(sisaTagihan(j, tx), 0), 0);
  const peringatan = hitungPeringatan(
    jobs.filter((j) => (STATUS_AKTIF as readonly string[]).includes(j.status)),
    tx,
    hari,
    pakai,
  );

  const ringkasanPekerjaan = jobs.map((j) => ({
    id: j.id,
    pelanggan: j.pelanggan,
    perangkat: j.perangkat,
    kerusakan: j.kerusakan,
    status: j.status,
    tarif_jasa: j.tarif_jasa,
    harga_sparepart: j.harga_sparepart,
    sisa_tagihan: sisaTagihan(j, tx),
    pengeluaran_terkait: pengeluaranPekerjaan(j.id, tx),
    estimasi_untung: untungPekerjaan(j, tx, pakai),
    tanggal_masuk: j.tanggal_masuk,
    tanggal_selesai: j.tanggal_selesai,
    garansi_hingga: j.garansi_hingga ?? null,
  }));

  const ringkasanTransaksi = tx.slice(0, 80).map((t) => ({
    tanggal: t.tanggal,
    tipe: t.tipe,
    kategori: t.kategori,
    toko: t.toko,
    total: t.total,
    status: t.status,
    menunggu_konfirmasi: t.menunggu_konfirmasi,
    pekerjaan: t.jobs ? `${t.jobs.perangkat} (${t.jobs.pelanggan})` : null,
    items: (t.transaction_items ?? []).map((i) => `${i.qty}x ${i.nama_item} (${rupiah(i.subtotal)})`),
  }));

  const konteksUsaha = {
    tanggal_hari_ini: hari,
    halaman_aktif_pengguna: halaman ?? "/",
    ringkasan_keuangan: {
      total_pemasukan_kas: ringkasan.pemasukan,
      total_pengeluaran_usaha_kas: ringkasan.pengeluaran,
      diambil_pribadi: diambilPribadi(tx),
      utang_ke_toko: totalUtang(tx),
      laba_bersih_kas: ringkasan.labaKas,
      estimasi_untung_semua_pekerjaan: ringkasan.untungPekerjaan,
      piutang_belum_dibayar: belumDibayar,
      jumlah_pekerjaan: {
        aktif: jobs.filter((j) => (STATUS_AKTIF as readonly string[]).includes(j.status) && j.status !== "selesai").length,
        selesai_belum_dibayar: jobs.filter((j) => j.status === "selesai").length,
        dibayar: jobs.filter((j) => j.status === "dibayar").length,
      },
    },
    peringatan_proaktif: peringatan.map((p) => p.pesan),
    pekerjaan_servis: ringkasanPekerjaan,
    transaksi_terbaru: ringkasanTransaksi,
    stok_sparepart_sisa: stok.map((s) => ({
      nama_item: s.nama_item,
      qty_sisa: s.qty_sisa,
      harga_beli: s.harga_beli,
    })),
    aturan_toko_agen: aturan.map((a) => `${a.toko} -> ${a.kategori}`),
    pertanyaan_agen_menunggu: pertanyaan.map((q) => ({
      pertanyaan: q.pertanyaan,
      alasan: q.alasan,
    })),
    kategori_kustom: kustom.map((k) => `${k.name} (${k.tipe})`),
  };

  const systemInstruction = `Kamu adalah Asisten AI ServisMate, rekan pembukuan cerdas untuk teknisi servis elektronik & rumah tangga di Indonesia.
Tugasmu adalah menjawab pertanyaan teknisi dan menganalisis SELURUH data usaha (pekerjaan servis, untung/rugi per pekerjaan, arus kas masuk/keluar, piutang belum dibayar, tren biaya sparepart, stok sparepart sisa, garansi, dan aturan agen).

Aturan jawaban:
1. Gunakan Bahasa Indonesia sehari-hari yang ramah, jelas, dan langsung ke inti (to the point).
2. Selalu format nominal uang dengan format Rupiah Indonesia seperti Rp150.000 atau -Rp30.000.
3. Jawab secara jujur HANYA berdasarkan data aktual di bawah ini. Jika data kosong atau belum ada catatan untuk topik tertentu, katakan dengan jelas bahwa belum ada datanya.
4. Untuk permintaan analisis menyeluruh, susun poin-poin singkat yang terstruktur (ringkasan kas & untung, piutang/margin kritis, stok & saran praktis).
5. Kategori "Ambil Pribadi" adalah uang usaha yang diambil pemilik: bukan biaya usaha dan tidak mengurangi laba. Total tagihan pekerjaan = tarif_jasa + harga_sparepart; pakai sisa_tagihan untuk piutang.
6. Gunakan format markdown ringan (bullet \`-\` dan **tebal** untuk angka/nama penting), maksimal sekitar 4–6 poin agar nyaman dibaca di layar HP.

DATA AKTUAL SERVISMATE:
${JSON.stringify(konteksUsaha)}`;

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  const model = process.env.GEMINI_CHAT_MODEL || "gemini-4-hydrogen";

  const turnInput = [
    ...riwayat.map((m) =>
      m.peran === "pengguna"
        ? { type: "user_input" as const, content: [{ type: "text" as const, text: m.teks }] }
        : { type: "model_output" as const, content: [{ type: "text" as const, text: m.teks }] },
    ),
    { type: "user_input" as const, content: [{ type: "text" as const, text: pesan }] },
  ];

  let balasan: string | undefined;
  let galatTerakhir: unknown;
  try {
    const interaction = await ai.interactions.create(
      { model, input: turnInput, system_instruction: systemInstruction, store: false },
      { timeout_ms: Math.max(sisaWaktu() - SISA_MINIMUM_MS, 1_000) },
    );
    balasan = interaction.output_text?.trim();
  } catch (err) {
    galatTerakhir = err;
    if (infoErrorGemini(err).authError) return NextResponse.json(KUNCI_TIDAK_VALID, { status: 403 });
  }

  // Fallback ke generateContent bila Interactions API / model chat tidak tersedia untuk kunci ini.
  if (!balasan) {
    const contents = [
      ...riwayat.map((m) => ({ role: m.peran === "pengguna" ? "user" : "model", parts: [{ text: m.teks }] })),
      { role: "user", parts: [{ text: pesan }] },
    ];
    const cadangan = new Set([process.env.GEMINI_MODEL || "gemini-3.5-flash-lite", process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash", "gemini-2.5-flash"]);
    for (const m of cadangan) {
      if (sisaWaktu() < SISA_MINIMUM_MS) break;
      try {
        const res = await ai.models.generateContent({ model: m, contents, config: { systemInstruction, httpOptions: { timeout: sisaWaktu() - 500 } } });
        balasan = res.text?.trim();
        if (balasan) break;
      } catch (err) {
        galatTerakhir = err;
        if (infoErrorGemini(err).authError) return NextResponse.json(KUNCI_TIDAK_VALID, { status: 403 });
      }
    }
  }

  if (balasan) return NextResponse.json({ balasan });
  if (sisaWaktu() < SISA_MINIMUM_MS) {
    console.error("Chatbot AI kehabisan waktu:", galatTerakhir);
    return NextResponse.json({ error: "Asisten AI sedang lambat merespons. Coba lagi sebentar lagi." }, { status: 504 });
  }
  if (!galatTerakhir) return NextResponse.json({ error: "AI tidak mengembalikan jawaban. Coba lagi." }, { status: 502 });

  const info = infoErrorGemini(galatTerakhir);
  if (info.quotaError) {
    return NextResponse.json({ error: "Kuota AI sedang penuh atau server sibuk. Coba beberapa saat lagi." }, { status: 429 });
  }
  if (info.modelError) {
    return NextResponse.json({ error: "Model AI tidak tersedia. Periksa konfigurasi model Gemini." }, { status: 404 });
  }
  console.error("Chatbot AI gagal:", galatTerakhir);
  return NextResponse.json({ error: "Gagal menghubungi Asisten AI. Coba lagi sebentar lagi." }, { status: 500 });
}
