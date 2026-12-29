import { NextResponse } from "next/server";
import { z } from "zod";
import { AgenError } from "@/lib/agent/error";
import { PESAN_KUNCI_SALAH, teksGemini } from "@/lib/agent/gemini";
import { rupiah } from "@/lib/domain/uang";

const InputLaporan = z.object({
  periode: z.string().trim().min(1).max(60),
  pemasukan: z.number().min(0),
  pengeluaran: z.number().min(0),
  pribadi: z.number().min(0).default(0),
  labaBersih: z.number(),
  piutang: z.number().min(0),
  pekerjaanSelesai: z.number().int().min(0),
  jumlahTransaksi: z.number().int().min(0),
});

export const maxDuration = 30;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = InputLaporan.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data ringkasan laporan tidak valid." }, { status: 400 });
  }

  const d = parsed.data;
  const prompt = `Kamu adalah konsultan keuangan UMKM untuk teknisi servis elektronik di Indonesia.
Susun ringkasan eksekutif singkat (maksimal 2 paragraf padat, bahasa formal-ramah, mudah dibaca pihak bank/KUR) untuk lampiran pengajuan modal kerja atau KUR mikro berdasarkan pembukuan periode ${d.periode}:
- Total Pemasukan Usaha: ${rupiah(d.pemasukan)}
- Total Pengeluaran Operasional & Spare Part: ${rupiah(d.pengeluaran)}
- Perkiraan Untung Usaha: ${rupiah(d.labaBersih)}
- Keperluan Pribadi Pemilik (bukan biaya usaha dan tidak mengurangi untung): ${rupiah(d.pribadi)}
- Belum Dibayar Pelanggan: ${rupiah(d.piutang)}
- Pekerjaan Servis Selesai/Dibayar: ${d.pekerjaanSelesai} pekerjaan (${d.jumlahTransaksi} transaksi tercatat)

Tekankan stabilitas perputaran usaha servis elektronik, keteraturan pencatatan transaksi digital, dan kelayakan arus kas untuk tambahan modal spare part/alat kerja. Pakai istilah persis seperti di atas. Tulis teks biasa tanpa Markdown.`;

  try {
    const narasi = await teksGemini({ contents: [{ role: "user", parts: [{ text: prompt }] }], batasAkhir: Date.now() + 25_000 });
    // Ringkasan ditampilkan, disalin, dan dicetak sebagai teks biasa; model kadang tetap menebalkan.
    return NextResponse.json({ narasi: narasi.replaceAll("**", "") });
  } catch (e) {
    if (e instanceof AgenError) {
      if (e.message === PESAN_KUNCI_SALAH) {
        return NextResponse.json({ error: "GEMINI_API_KEY tidak valid. Periksa kembali kunci di pengaturan Secrets." }, { status: 403 });
      }
      if (e.kode === "AI_BELUM_AKTIF") {
        return NextResponse.json({ error: "Fitur AI belum aktif. Isi GEMINI_API_KEY di pengaturan Secrets terlebih dahulu." }, { status: 501 });
      }
      if (e.kode === "AI_SIBUK") {
        return NextResponse.json({ error: "Kuota AI sedang penuh atau server sibuk. Coba beberapa saat lagi." }, { status: 429 });
      }
      if (e.kode === "AI_LAMBAT") {
        return NextResponse.json({ error: "AI sedang lambat merespons. Coba lagi sebentar lagi." }, { status: 504 });
      }
    }
    console.error("Laporan AI gagal:", e);
    return NextResponse.json({ error: "Gagal membuat ringkasan laporan." }, { status: 500 });
  }
}
