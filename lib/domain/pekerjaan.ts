import { rupiah, selisihHari, tambahHari } from "./uang";

export type StatusPekerjaan = "diterima" | "dikerjakan" | "menunggu_sparepart" | "selesai" | "dibayar" | "batal";

export const LABEL_STATUS: Record<StatusPekerjaan, string> = {
  diterima: "Diterima",
  dikerjakan: "Dikerjakan",
  menunggu_sparepart: "Menunggu Sparepart",
  selesai: "Siap Diambil",
  dibayar: "Lunas",
  batal: "Batal",
};

/** Transisi tombol utama (design.md keputusan 1). Lunas dan Batal adalah status akhir. */
export const STATUS_BERIKUTNYA: Record<StatusPekerjaan, StatusPekerjaan | null> = {
  diterima: "dikerjakan",
  dikerjakan: "selesai",
  menunggu_sparepart: "dikerjakan",
  selesai: "dibayar",
  dibayar: null,
  batal: null,
};

/** Pekerjaan yang masih bisa menerima pengeluaran dan menjadi kandidat agen. */
export const STATUS_AKTIF = ["diterima", "dikerjakan", "menunggu_sparepart", "selesai"] as const satisfies readonly StatusPekerjaan[];

/** Status yang boleh dipilih di form ubah; Lunas dan Batal hanya lewat tombol karena mencatat pemasukan. */
export const STATUS_BISA_DIUBAH = STATUS_AKTIF;

export const bisaTungguSparepart = (status: StatusPekerjaan) => status === "dikerjakan";
export const bisaBatal = (status: StatusPekerjaan) => status !== "dibayar" && status !== "batal";

export type Pekerjaan = {
  id: string;
  pelanggan: string;
  perangkat: string;
  status: StatusPekerjaan;
  tarif_jasa: number;
  harga_sparepart: number;
  tanggal_selesai: string | null;
};

type Tagihan = Pick<Pekerjaan, "tarif_jasa" | "harga_sparepart">;

/** Total tagihan ke pelanggan = tarif jasa + harga sparepart ke pelanggan. */
export function totalTagihan(job: Tagihan): number {
  return job.tarif_jasa + job.harga_sparepart;
}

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

/** Untung = total tagihan − pengeluaran terkait. */
export function untungPekerjaan(job: Pick<Pekerjaan, "id"> & Tagihan, transaksi: TransaksiRingkas[]): number {
  return totalTagihan(job) - pengeluaranPekerjaan(job.id, transaksi);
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
          pesan: `${namaPekerjaan(job)} selesai ${hari} hari lalu, belum dibayar ${rupiah(totalTagihan(job))}.`,
        });
      }
    }
  }

  for (const job of jobs) {
    if (job.status === "batal") continue;
    const keluar = pengeluaranPekerjaan(job.id, transaksi);
    const tagihan = totalTagihan(job);
    const untung = tagihan - keluar;
    if (keluar > 0 && tagihan > 0 && untung < tagihan * 0.2) {
      hasil.push({
        jenis: "margin",
        jobId: job.id,
        pesan: `${namaPekerjaan(job)}: sparepart ${rupiah(keluar)}, tagihan ${rupiah(tagihan)}, ${untung < 0 ? `rugi ${rupiah(-untung)}` : `untung hanya ${rupiah(untung)}`}.`,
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
