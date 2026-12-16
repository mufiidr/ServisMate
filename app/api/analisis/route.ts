import { ApiError, GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { z } from "zod";
import { diambilPribadi, pengeluaranUsaha, rupiah } from "@/lib/domain/uang";

const InputAnalisis = z.object({
  pekerjaan: z.array(z.record(z.string(), z.unknown())).max(200).default([]),
  transaksi: z.array(z.record(z.string(), z.unknown())).max(300).default([]),
});

export const maxDuration = 30;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = InputAnalisis.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data pekerjaan atau transaksi tidak valid." }, { status: 400 });
  }

  const { pekerjaan, transaksi } = parsed.data;
  if (pekerjaan.length === 0 && transaksi.length === 0) {
    return NextResponse.json(
      { error: "Belum ada data pekerjaan atau transaksi untuk dianalisis." },
      { status: 400 },
    );
  }

  // Angka usaha vs pribadi dihitung server agar model tidak menganggap Ambil Pribadi sebagai biaya (spec uang-pribadi).
  const TxRingkas = z.object({
    total: z.number(), tipe: z.enum(["masuk", "keluar"]), kategori: z.string(), menunggu_konfirmasi: z.boolean().default(false),
  });
  const txSah = transaksi.flatMap((t) => {
    const r = TxRingkas.safeParse(t);
    return r.success ? [r.data] : [];
  });
  const usaha = pengeluaranUsaha(txSah);
  const pribadi = diambilPribadi(txSah);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Fitur AI belum aktif. Isi GEMINI_API_KEY di pengaturan Secrets terlebih dahulu." },
      { status: 501 },
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  const prompt = `Kamu adalah asisten keuangan untuk teknisi servis elektronik/rumah tangga.
Berdasarkan data pekerjaan dan riwayat transaksi berikut, buat analisis ringkas maksimal 3 poin (bullet points) yang mudah dipahami teknisi dalam Bahasa Indonesia sehari-hari (format rupiah seperti Rp150.000):
1. Ringkasan pemasukan, pengeluaran sparepart, dan estimasi laba bersih.
2. Peringatan jika ada margin keuntungan yang terlalu tipis atau piutang pelanggan yang belum dibayar.
3. Satu saran praktis singkat untuk meningkatkan arus kas.

Total tagihan pekerjaan = tarif_jasa + harga_sparepart (harga sparepart ke pelanggan). sisa_tagihan = tagihan yang belum dibayar setelah dikurangi DP/cicilan; pakai sisa_tagihan untuk piutang. Pemasukan yang punya job_id adalah pembayaran pelanggan untuk pekerjaan itu. Status "selesai" berarti siap diambil tetapi belum dibayar, "dibayar" berarti lunas, "batal" berarti dibatalkan (tarif_jasa = ongkos cek).

Transaksi berkategori "Ambil Pribadi" adalah uang usaha yang diambil pemilik untuk keperluan sendiri: bukan biaya usaha dan tidak mengurangi laba. Sebutkan terpisah sebagai "diambil pribadi".
Total pengeluaran usaha (sudah tanpa Ambil Pribadi): ${rupiah(usaha)}. Total diambil pribadi: ${rupiah(pribadi)}.

Data Pekerjaan: ${JSON.stringify(pekerjaan)}
Data Transaksi: ${JSON.stringify(transaksi)}`;

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        httpOptions: { timeout: 25_000 },
      },
    });

    const teks = response.text?.trim();
    if (!teks) {
      return NextResponse.json({ error: "AI tidak mengembalikan ringkasan. Coba lagi." }, { status: 502 });
    }

    return NextResponse.json({ hasil: teks });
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
    console.error("Analisis AI gagal:", error);
    return NextResponse.json({ error: "Gagal menghasilkan analisis AI. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
