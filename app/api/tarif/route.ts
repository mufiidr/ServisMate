import { NextResponse } from "next/server";
import { z } from "zod";
import { semuaPekerjaan, semuaStok, transaksi } from "@/lib/data";
import { KATEGORI_PRIBADI } from "@/lib/domain/uang";

const InputTarif = z.object({
  perangkat: z.string().trim().min(1, "Isi jenis perangkat dulu").max(100),
  kerusakan: z.string().trim().max(200).optional().default(""),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = InputTarif.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const kataPerangkat = parsed.data.perangkat.toLowerCase();
  const kataKerusakan = parsed.data.kerusakan.toLowerCase();
  const kataKunci = `${kataPerangkat} ${kataKerusakan}`
    .split(/\s+/)
    .map((k) => k.replace(/[^a-z0-9]/g, ""))
    .filter((k) => k.length >= 2);

  const [jobs, daftarTx, stok] = await Promise.all([semuaPekerjaan(), transaksi({ batas: 200 }), semuaStok()]);

  const jobSerupa = jobs.filter((j) => {
    const p = j.perangkat.toLowerCase();
    const k = (j.kerusakan ?? "").toLowerCase();
    return p.includes(kataPerangkat) || kataPerangkat.includes(p) || kataKunci.some((w) => k.includes(w));
  });

  const biayaPerJob = jobSerupa
    .map((j) => {
      const keluar = daftarTx
        .filter((t) => t.job_id === j.id && t.tipe === "keluar" && !t.menunggu_konfirmasi)
        .reduce((n, t) => n + t.total, 0);
      return { tarif: j.tarif_jasa, keluar, nama: `${j.perangkat} ${j.pelanggan}` };
    })
    .filter((x) => x.keluar > 0 || x.tarif > 0);

  const rataSparepart =
    biayaPerJob.length > 0
      ? Math.round(biayaPerJob.reduce((n, x) => n + x.keluar, 0) / biayaPerJob.length)
      : 0;

  const targetUntungMinimal = 100_000;
  const tarifDisarankan = Math.max(
    100_000,
    Math.ceil((rataSparepart + targetUntungMinimal) / 5_000) * 5_000,
  );

  // Perbandingan harga toko termurah untuk kata kunci terkait (KF-19)
  const kandidatHarga: { toko: string; item: string; harga: number }[] = [];
  for (const t of daftarTx) {
    if (t.tipe !== "keluar" || !t.toko || t.kategori === KATEGORI_PRIBADI) continue;
    for (const it of t.transaction_items) {
      const nama = it.nama_item.toLowerCase();
      if (kataKunci.some((w) => nama.includes(w)) || jobSerupa.some((j) => j.id === t.job_id)) {
        kandidatHarga.push({ toko: t.toko, item: it.nama_item, harga: it.harga || it.subtotal });
      }
    }
  }
  kandidatHarga.sort((a, b) => a.harga - b.harga);
  const tokoTermurah = kandidatHarga[0] ?? null;

  // Cek stok sparepart sisa yang relevan (KF-20)
  const stokCocok = stok.filter((s) => {
    const nama = s.nama_item.toLowerCase();
    return s.qty_sisa > 0 && kataKunci.some((w) => nama.includes(w));
  });

  return NextResponse.json({
    tarifDisarankan,
    estimasiSparepart: rataSparepart,
    jumlahRiwayat: jobSerupa.length,
    tokoTermurah,
    stokCocok: stokCocok.map((s) => ({ nama: s.nama_item, qty: s.qty_sisa })),
  });
}
