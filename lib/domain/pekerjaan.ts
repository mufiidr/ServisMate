<<<<<<< HEAD
import { rupiah, selisihHari, tambahHari } from "./uang";
=======
import { pengeluaranUsaha, rupiah, selisihHari, tambahHari, tanggalId, type MetodeBayar } from "./uang";
import { peringatanUtang } from "./utang";
>>>>>>> 45163899fb737ebd9fd5176ae213b20f6a272e94

export type StatusPekerjaan = "dikerjakan" | "selesai" | "dibayar";

export const LABEL_STATUS: Record<StatusPekerjaan, string> = {
  dikerjakan: "Dikerjakan",
  selesai: "Selesai",
  dibayar: "Dibayar",
};

export const STATUS_BERIKUTNYA: Record<StatusPekerjaan, StatusPekerjaan | null> = {
  dikerjakan: "selesai",
  selesai: "dibayar",
  dibayar: null,
};

export type Pekerjaan = {
  id: string;
  pelanggan: string;
  perangkat: string;
  status: StatusPekerjaan;
  tarif_jasa: number;
  tanggal_selesai: string | null;
};

export type TransaksiRingkas = {
  tanggal: string;
  total: number;
  tipe: "masuk" | "keluar";
  kategori: string;
  job_id: string | null;
  menunggu_konfirmasi: boolean;
};

/** Pengeluaran final yang dikaitkan ke pekerjaan; transaksi yang masih menunggu konfirmasi tidak dihitung. */
export function pengeluaranPekerjaan(jobId: string, transaksi: TransaksiRingkas[]): number {
  return transaksi
    .filter((t) => t.job_id === jobId && t.tipe === "keluar" && !t.menunggu_konfirmasi)
    .reduce((n, t) => n + t.total, 0);
}

/** Untung = tarif jasa − pengeluaran terkait (design.md keputusan 3). */
export function untungPekerjaan(job: Pick<Pekerjaan, "id" | "tarif_jasa">, transaksi: TransaksiRingkas[]): number {
  return job.tarif_jasa - pengeluaranPekerjaan(job.id, transaksi);
}

export function labelUntung(untung: number): string {
  return untung < 0 ? `Rugi ${rupiah(-untung)}` : `Untung ${rupiah(untung)}`;
}

export function namaPekerjaan(job: Pick<Pekerjaan, "perangkat" | "pelanggan">): string {
  return `Servis ${job.perangkat} ${job.pelanggan}`;
}

export type Peringatan = { jenis: "piutang" | "margin" | "tren"; pesan: string; jobId?: string };

/** Peringatan proaktif beranda (spec beranda-peringatan). */
export function hitungPeringatan(jobs: Pekerjaan[], transaksi: TransaksiRingkas[], hariIni: string): Peringatan[] {
  const hasil: Peringatan[] = [];

  for (const job of jobs) {
    if (job.status === "selesai" && job.tanggal_selesai) {
      const hari = selisihHari(job.tanggal_selesai, hariIni);
      if (hari >= 3) {
        hasil.push({
          jenis: "piutang",
          jobId: job.id,
          pesan: `${namaPekerjaan(job)} selesai ${hari} hari lalu, belum dibayar ${rupiah(job.tarif_jasa)}.`,
        });
      }
    }
  }

  for (const job of jobs) {
    const keluar = pengeluaranPekerjaan(job.id, transaksi);
    const untung = job.tarif_jasa - keluar;
    if (keluar > 0 && job.tarif_jasa > 0 && untung < job.tarif_jasa * 0.2) {
      hasil.push({
        jenis: "margin",
        jobId: job.id,
        pesan: `${namaPekerjaan(job)}: sparepart ${rupiah(keluar)}, tarif ${rupiah(job.tarif_jasa)}, ${untung < 0 ? `rugi ${rupiah(-untung)}` : `untung hanya ${rupiah(untung)}`}.`,
      });
    }
  }

  // Minggu ini = 7 hari terakhir termasuk hari ini; minggu lalu = 7 hari sebelumnya.
  const awalIni = tambahHari(hariIni, -6);
  const awalLalu = tambahHari(hariIni, -13);
  let ini = 0;
  let lalu = 0;
  for (const t of transaksi) {
    if (t.tipe !== "keluar" || t.kategori !== "Sparepart" || t.menunggu_konfirmasi) continue;
    if (t.tanggal >= awalIni && t.tanggal <= hariIni) ini += t.total;
    else if (t.tanggal >= awalLalu && t.tanggal < awalIni) lalu += t.total;
  }
  if (lalu > 0) {
    const naik = Math.round(((ini - lalu) / lalu) * 100);
    if (naik >= 30) hasil.push({ jenis: "tren", pesan: `Pengeluaran sparepart minggu ini naik ${naik}%.` });
  }

  return hasil;
}

export type RingkasanKeuntungan = {
  pemasukan: number;
  pengeluaran: number;
  labaKas: number;
  untungPekerjaan: number;
};

/** Ringkasan keuntungan kas (masuk - biaya usaha final, tanpa Ambil Pribadi) dan estimasi total untung seluruh pekerjaan. */
export function hitungRingkasanKeuntungan(
  jobs: (Pick<Pekerjaan, "id"> & Tagihan)[],
  transaksi: TransaksiRingkas[],
  pemakaian: PemakaianStok[] = [],
): RingkasanKeuntungan {
  const pemasukan = transaksi.filter((t) => t.tipe === "masuk" && !t.menunggu_konfirmasi).reduce((n, t) => n + t.total, 0);
  const pengeluaran = pengeluaranUsaha(transaksi);
  const untungPekerjaanTotal = jobs.reduce((n, j) => n + untungPekerjaan(j, transaksi, pemakaian), 0);
  return {
    pemasukan,
    pengeluaran,
    labaKas: pemasukan - pengeluaran,
    untungPekerjaan: untungPekerjaanTotal,
  };
}

<<<<<<< HEAD
=======
/** Pesan penolakan pembayaran, atau null bila boleh dicatat (spec pembayaran-pekerjaan). */
export function tolakPembayaran(status: StatusPekerjaan, tagihan: number, sisa: number, nominal: number): string | null {
  if (status === "dibayar" || status === "batal") return "Pekerjaan ini sudah tidak menerima pembayaran.";
  if (tagihan <= 0) return "Isi tarif jasa atau harga sparepart dulu sebelum mencatat pembayaran";
  if (nominal > sisa) return `Pembayaran melebihi sisa tagihan ${rupiah(Math.max(sisa, 0))}`;
  return null;
}

/** Saat batal: ongkos cek dipotong dari pembayaran yang sudah masuk. */
export function rencanaBatal(ongkosCek: number, dibayar: number): { masuk: number; kembali: number } {
  const kurang = ongkosCek - dibayar;
  return { masuk: Math.max(kurang, 0), kembali: Math.max(-kurang, 0) };
}

/** Pesan penolakan bila tagihan baru di bawah yang sudah dibayar, atau null. */
export function tolakTagihanBaru(tagihanBaru: number, dibayar: number): string | null {
  return tagihanBaru < dibayar ? `Total tagihan tidak boleh lebih kecil dari yang sudah dibayar (${rupiah(dibayar)})` : null;
}
>>>>>>> 45163899fb737ebd9fd5176ae213b20f6a272e94
