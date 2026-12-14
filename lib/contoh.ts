import { tambahHari } from "./domain/uang";

/** Data contoh fiktif untuk juri (spec data-contoh). Tanggal relatif terhadap hari ini. */
export function dataContoh(hari: string) {
  const h = (n: number) => tambahHari(hari, -n);
  const jobs = [
    { kunci: "tv", pelanggan: "Bu Rina", no_hp: "081200000001", perangkat: "TV", kerusakan: "Mati total, bagian power", status: "dikerjakan", tarif_jasa: 150000, tanggal_masuk: h(2), tanggal_selesai: null },
    { kunci: "kulkas", pelanggan: "Pak Budi", no_hp: "081200000002", perangkat: "Kulkas", kerusakan: "Tidak dingin, kapasitor lemah", status: "selesai", tarif_jasa: 300000, tanggal_masuk: h(9), tanggal_selesai: h(5) },
    { kunci: "hp", pelanggan: "Andi", no_hp: "081200000003", perangkat: "HP", kerusakan: "LCD pecah", status: "dikerjakan", tarif_jasa: 200000, tanggal_masuk: h(3), tanggal_selesai: null },
    { kunci: "ac", pelanggan: "Bu Sari", no_hp: "081200000004", perangkat: "AC", kerusakan: "Freon habis", status: "dibayar", tarif_jasa: 250000, tanggal_masuk: h(12), tanggal_selesai: h(9) },
  ] as const;

  const transaksi = [
    { job: "kulkas", tanggal: h(7), toko: "Toko Sparepart Maju", total: 45000, kategori: "Sparepart", tipe: "keluar", item: "Kapasitor 35uF" },
    { job: "kulkas", tanggal: h(6), toko: null, total: 20000, kategori: "Transport ke Lokasi", tipe: "keluar", item: null },
    { job: "hp", tanggal: h(1), toko: "Marketplace", total: 180000, kategori: "Sparepart", tipe: "keluar", item: "LCD Samsung A12" },
    { job: "ac", tanggal: h(10), toko: "Toko Elektronik Sinar", total: 90000, kategori: "Sparepart", tipe: "keluar", item: "Freon R32 1kg" },
    { job: "ac", tanggal: h(8), toko: null, total: 250000, kategori: "Ongkos Servis", tipe: "masuk", item: null },
    { job: null, tanggal: h(3), toko: "Toko Sparepart Maju", total: 25000, kategori: "Bahan Habis Pakai", tipe: "keluar", item: "Timah solder 0.8mm" },
  ] as const;

  return { jobs, transaksi };
}
