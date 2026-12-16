import { rupiah, selisihHari, tambahHari } from "./uang";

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

/** Ringkasan keuntungan kas (masuk - keluar final) dan estimasi total untung seluruh pekerjaan. */
export function hitungRingkasanKeuntungan(
  jobs: Pick<Pekerjaan, "id" | "tarif_jasa">[],
  transaksi: TransaksiRingkas[],
): RingkasanKeuntungan {
  let pemasukan = 0;
  let pengeluaran = 0;
  for (const t of transaksi) {
    if (t.menunggu_konfirmasi) continue;
    if (t.tipe === "masuk") pemasukan += t.total;
    else if (t.tipe === "keluar") pengeluaran += t.total;
  }
  const untungPekerjaanTotal = jobs.reduce((n, j) => n + untungPekerjaan(j, transaksi), 0);
  return {
    pemasukan,
    pengeluaran,
    labaKas: pemasukan - pengeluaran,
    untungPekerjaan: untungPekerjaanTotal,
  };
}

