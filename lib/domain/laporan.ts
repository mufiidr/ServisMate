import type { Pekerjaan, TransaksiRingkas } from "./pekerjaan";
import { ringkasKeuangan } from "./ringkasan";
import { labelKategori } from "./uang";

type TransaksiEkspor = TransaksiRingkas & {
  status: string;
  jobs: { pelanggan: string; perangkat: string } | null;
  transaction_items: { nama_item: string; qty: number }[];
};

/** Angka laporan pinjaman; satu sumber dengan Beranda dan Asisten AI (spec asisten-ai). `bulan` = YYYY-MM. */
export function angkaLaporan(jobs: Pekerjaan[], transaksi: TransaksiRingkas[], bulan: string) {
  const final = transaksi.filter((t) => !t.menunggu_konfirmasi);
  return {
    bulan: ringkasKeuangan({ jobs, transaksi, bulan }),
    semua: ringkasKeuangan({ jobs, transaksi }),
    // Arus kas mencakup semua uang keluar, termasuk yang diambil pribadi.
    totalKeluar: final.filter((t) => t.tipe === "keluar").reduce((n, t) => n + t.total, 0),
    jumlahBulan: final.filter((t) => t.tanggal.startsWith(bulan)).length,
    jumlahSemua: final.length,
    pekerjaanSelesai: jobs.filter((j) => j.status === "selesai" || j.status === "dibayar").length,
  };
}

export type AngkaLaporan = ReturnType<typeof angkaLaporan>;

/** Isi CSV Riwayat tanpa baris judul. */
export function barisCsv(transaksi: TransaksiEkspor[]): (string | number)[][] {
  return transaksi.map((t) => [
    t.tanggal,
    t.tipe === "masuk" ? "Pemasukan" : "Pengeluaran",
    labelKategori(t.kategori),
    t.toko ?? "-",
    t.transaction_items.map((i) => `${i.qty}x ${i.nama_item}`).join("; ") || "-",
    t.jobs ? `Servis ${t.jobs.perangkat} ${t.jobs.pelanggan}` : "-",
    t.tipe === "masuk" ? t.total : -t.total,
    t.menunggu_konfirmasi ? "Menunggu Konfirmasi" : t.status === "perlu_dicek" ? "Perlu Dicek" : "Sudah Dicek",
  ]);
}
