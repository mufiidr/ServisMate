import { tambahHari } from "./domain/uang";

/** Data contoh fiktif untuk juri (spec data-contoh & Proposal v4.0 §3.4). Tanggal relatif terhadap hari ini. */
export function dataContoh(hari: string) {
  const h = (n: number) => tambahHari(hari, -n);
  const jobs = [
    {
      kunci: "tv",
      pelanggan: "Bu Rina",
      no_hp: "081200000001",
      perangkat: "TV",
      kerusakan: "Mati total, bagian power",
      status: "dikerjakan",
      tarif_jasa: 150000,
      tanggal_masuk: h(2),
      tanggal_selesai: null,
      garansi_hingga: null,
    },
    {
      kunci: "kulkas",
      pelanggan: "Pak Budi",
      no_hp: "081200000002",
      perangkat: "Kulkas",
      kerusakan: "Tidak dingin, kapasitor lemah",
      status: "selesai",
      tarif_jasa: 300000,
      tanggal_masuk: h(9),
      tanggal_selesai: h(5),
      garansi_hingga: tambahHari(h(5), 30),
    },
    {
      kunci: "hp",
      pelanggan: "Andi",
      no_hp: "081200000003",
      perangkat: "HP",
      kerusakan: "LCD pecah",
      status: "dikerjakan",
      tarif_jasa: 200000,
      tanggal_masuk: h(3),
      tanggal_selesai: null,
      garansi_hingga: null,
    },
    {
      kunci: "ac",
      pelanggan: "Bu Sari",
      no_hp: "081200000004",
      perangkat: "AC",
      kerusakan: "Freon habis",
      status: "dibayar",
      tarif_jasa: 250000,
      tanggal_masuk: h(12),
      tanggal_selesai: h(9),
      garansi_hingga: tambahHari(h(9), 30),
    },
  ] as const;

  // Minggu ini (h(0)..h(6)) Sparepart = 180.000 + 15.000 + 15.000 = 210.000
  // Minggu lalu (h(7)..h(13)) Sparepart = 150.000 -> kenaikan tepat +40% (Proposal §3.4).
  const transaksi = [
    {
      job: "kulkas",
      tanggal: h(6),
      toko: "Toko Sparepart Maju",
      total: 15000,
      kategori: "Sparepart",
      tipe: "keluar",
      item: "Kapasitor 35uF",
      input_method: "chat",
      langkah: [
        "Mengecek 4 pekerjaan aktif",
        "Mencocokkan ke Servis Kulkas Pak Budi",
        "Menyimpan otomatis",
      ],
    },
    {
      job: "kulkas",
      tanggal: h(6),
      toko: null,
      total: 20000,
      kategori: "Transport ke Lokasi",
      tipe: "keluar",
      item: null,
      input_method: "manual",
      langkah: [],
    },
    {
      job: "hp",
      tanggal: h(1),
      toko: "Marketplace",
      total: 180000,
      kategori: "Sparepart",
      tipe: "keluar",
      item: "LCD Samsung A12",
      input_method: "foto",
      langkah: [
        "Membaca struk (1 barang, total Rp180.000)",
        "Toko dikenal: Marketplace → Sparepart",
        "Mencocokkan ke Servis HP Andi",
        "Menyimpan otomatis",
      ],
    },
    {
      job: "ac",
      tanggal: h(10),
      toko: "Toko Elektronik Sinar",
      total: 150000,
      kategori: "Sparepart",
      tipe: "keluar",
      item: "Freon R32 1kg",
      input_method: "foto",
      langkah: [],
    },
    {
      job: "ac",
      tanggal: h(8),
      toko: null,
      total: 250000,
      kategori: "Ongkos Servis",
      tipe: "masuk",
      item: null,
      input_method: "sistem",
      langkah: [],
    },
    {
      job: null,
      tanggal: h(2),
      toko: "Toko Sparepart Maju",
      total: 15000,
      kategori: "Sparepart",
      tipe: "keluar",
      item: "Elco 450V 100uF",
      input_method: "manual",
      langkah: [],
    },
    {
      job: null,
      tanggal: h(3),
      toko: "Toko Sparepart Maju",
      total: 25000,
      kategori: "Bahan Habis Pakai",
      tipe: "keluar",
      item: "Timah solder 0.8mm",
      input_method: "manual",
      langkah: [],
    },
  ] as const;

  const stok = [
    { nama_item: "Elco 450V 100uF", qty_sisa: 2, harga_beli: 7500 },
    { nama_item: "Timah solder 0.8mm", qty_sisa: 1, harga_beli: 25000 },
  ] as const;

  const aturan = [{ toko: "Toko Sparepart Maju", kategori: "Sparepart" }] as const;

  return { jobs, transaksi, stok, aturan };
}
