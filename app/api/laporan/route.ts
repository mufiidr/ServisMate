import { ApiError, GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { z } from "zod";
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

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Fitur AI belum aktif. Isi GEMINI_API_KEY di pengaturan Secrets terlebih dahulu." },
      { status: 501 },
    );
  }

  const d = parsed.data;
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  const prompt = `Kamu adalah konsultan keuangan UMKM untuk teknisi servis elektronik di Indonesia.
Susun ringkasan eksekutif singkat (maksimal 2 paragraf padat, bahasa formal-ramah, mudah dibaca pihak bank/KUR) untuk lampiran pengajuan modal kerja atau KUR mikro berdasarkan pembukuan periode ${d.periode}:
- Total Pemasukan Usaha: ${rupiah(d.pemasukan)}
- Total Pengeluaran Operasional & Sparepart: ${rupiah(d.pengeluaran)}
- Estimasi Laba Bersih Usaha: ${rupiah(d.labaBersih)}
- Diambil Pribadi oleh Pemilik (prive, bukan biaya usaha dan tidak mengurangi laba): ${rupiah(d.pribadi)}
- Piutang Pelanggan Berjalan: ${rupiah(d.piutang)}
- Pekerjaan Servis Selesai/Dibayar: ${d.pekerjaanSelesai} pekerjaan (${d.jumlahTransaksi} transaksi tercatat)

Tekankan stabilitas perputaran usaha servis elektronik, keteraturan pencatatan transaksi digital, dan kelayakan arus kas untuk tambahan modal sparepart/alat kerja.`;

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { httpOptions: { timeout: 25_000 } },
    });
    const teks = response.text?.trim();
    if (!teks) {
      return NextResponse.json({ error: "AI tidak mengembalikan narasi laporan. Coba lagi." }, { status: 502 });
    }
    return NextResponse.json({ narasi: teks });
  } catch (error) {
    if (error instanceof ApiError) {
      if ((error.status === 400 || error.status === 403) && /API.?key/i.test(error.message)) {
        return NextResponse.json(
          { error: "GEMINI_API_KEY tidak valid. Periksa kembali kunci di pengaturan Secrets." },
          { status: 403 },
        );
      }
      if (error.status === 429) {
        return NextResponse.json(
          { error: "Kuota AI sedang penuh atau server sibuk. Coba beberapa saat lagi." },
          { status: 429 },
        );
      }
    }
    console.error("Laporan AI gagal:", error);
    return NextResponse.json({ error: "Gagal menyusun narasi laporan modal." }, { status: 500 });
  }
}
