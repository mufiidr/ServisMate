import { pengeluaranUsaha, rupiah, selisihHari, tambahHari, tanggalId, type MetodeBayar } from "./uang";
import { peringatanUtang } from "./utang";

export type StatusPekerjaan = "diterima" | "dikerjakan" | "menunggu_sparepart" | "selesai" | "dibayar" | "batal";

export const LABEL_STATUS: Record<StatusPekerjaan, string> = {
  diterima: "Diterima",
  dikerjakan: "Dikerjakan",
  menunggu_sparepart: "Menunggu Spare Part",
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

/** Pilihan isian Perangkat; "Lainnya" membuka isian bebas (spec pekerjaan-servis: Pilihan perangkat). */
export const JENIS_PERANGKAT = ["HP", "Tablet", "Laptop", "Komputer/PC", "TV", "Kulkas", "Mesin Cuci", "AC", "Kipas Angin", "Rice Cooker", "Dispenser", "Setrika"] as const;

/** Status yang masih dikerjakan, sebelum Siap Diambil: jadwal pengambilan masih relevan (spec pekerjaan-servis). */
export const janjiAktif = (status: StatusPekerjaan) => status === "diterima" || status === "dikerjakan" || status === "menunggu_sparepart";

export const BATAS_BELUM_DIAMBIL_HARI = 30;

/** Pesan penolakan janji selesai, atau null bila boleh disimpan. */
export function tolakJanji(janji: string | null, tanggalMasuk: string): string | null {
  return janji && janji < tanggalMasuk ? "Jadwal pengambilan tidak boleh sebelum tanggal masuk" : null;
}

export type Pekerjaan = {
  id: string;
  pelanggan: string;
  perangkat: string;
  status: StatusPekerjaan;
  tarif_jasa: number;
  harga_sparepart: number;
  tanggal_selesai: string | null;
  janji_selesai?: string | null;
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
  metode?: MetodeBayar;
  toko?: string | null;
  tempo?: boolean;
  tempo_lunas?: string | null;
};

/** Pengeluaran final yang dikaitkan ke pekerjaan; transaksi yang masih menunggu konfirmasi tidak dihitung. */
export function pengeluaranPekerjaan(jobId: string, transaksi: TransaksiRingkas[]): number {
  return transaksi
    .filter((t) => t.job_id === jobId && t.tipe === "keluar" && !t.menunggu_konfirmasi)
    .reduce((n, t) => n + t.total, 0);
}

/** Uang dari pelanggan yang sudah masuk: pemasukan final yang dikaitkan ke pekerjaan (DP, cicilan, pelunasan). */
export function sudahDibayar(jobId: string, transaksi: TransaksiRingkas[]): number {
  return transaksi
    .filter((t) => t.job_id === jobId && t.tipe === "masuk" && !t.menunggu_konfirmasi)
    .reduce((n, t) => n + t.total, 0);
}

/** Sisa tagihan = total tagihan − sudah dibayar. */
export function sisaTagihan(job: Pick<Pekerjaan, "id"> & Tagihan, transaksi: TransaksiRingkas[]): number {
  return totalTagihan(job) - sudahDibayar(job.id, transaksi);
}

/** Untung = total tagihan − pengeluaran terkait. */
export type PemakaianStok = { job_id: string; qty: number; harga_beli: number };

/** Modal sparepart dari stok yang dipakai pekerjaan ini (spec untung-pekerjaan); bukan arus kas. */
export function modalStokPekerjaan(jobId: string, pemakaian: PemakaianStok[]): number {
  return pemakaian.filter((p) => p.job_id === jobId).reduce((n, p) => n + p.qty * p.harga_beli, 0);
}

/** Pesan penolakan pemakaian stok, atau null bila boleh (spec stok-sparepart). */
export function tolakPakaiStok(status: StatusPekerjaan, nama: string, sisa: number, qty: number): string | null {
  if (status === "dibayar" || status === "batal") return "Pekerjaan ini sudah tidak bisa diubah.";
  if (qty > sisa) return `Stok ${nama} hanya tersisa ${sisa}`;
  return null;
}

export function untungPekerjaan(job: Pick<Pekerjaan, "id"> & Tagihan, transaksi: TransaksiRingkas[], pemakaian: PemakaianStok[] = []): number {
  return totalTagihan(job) - pengeluaranPekerjaan(job.id, transaksi) - modalStokPekerjaan(job.id, pemakaian);
}

export function labelUntung(untung: number): string {
  return untung < 0 ? `Rugi ${rupiah(-untung)}` : `Untung ${rupiah(untung)}`;
}

/** True bila setiap kata pencarian ada di pelanggan, perangkat, atau merek/tipe (spec pekerjaan-servis: Cari pekerjaan). */
export function cocokCari(job: Pick<Pekerjaan, "perangkat" | "pelanggan"> & { merek_tipe?: string | null }, cari: string): boolean {
  const teks = `${job.pelanggan} ${job.perangkat} ${job.merek_tipe ?? ""}`.toLowerCase();
  return cari.toLowerCase().split(/\s+/).every((kata) => teks.includes(kata));
}

export function namaPekerjaan(job: Pick<Pekerjaan, "perangkat" | "pelanggan">): string {
  return `Servis ${job.perangkat} ${job.pelanggan}`;
}

export type Peringatan = { jenis: "piutang" | "margin" | "tren" | "utang" | "janji" | "belum_diambil"; pesan: string; jobId?: string };

/** Peringatan proaktif beranda (spec beranda-peringatan). */
export function hitungPeringatan(jobs: Pekerjaan[], transaksi: TransaksiRingkas[], hariIni: string, pemakaian: PemakaianStok[] = []): Peringatan[] {
  const hasil: Peringatan[] = [];

  for (const job of jobs) {
    if (job.status === "selesai" && job.tanggal_selesai) {
      const hari = selisihHari(job.tanggal_selesai, hariIni);
      const sisa = sisaTagihan(job, transaksi);
      if (hari >= 3 && sisa > 0) {
        hasil.push({
          jenis: "piutang",
          jobId: job.id,
          pesan: `${namaPekerjaan(job)} selesai ${hari} hari lalu, belum dibayar ${rupiah(sisa)}.`,
        });
      }
      // Tepat setelah piutang pekerjaan yang sama (design tambah-janji-selesai keputusan 2).
      if (hari >= BATAS_BELUM_DIAMBIL_HARI) {
        hasil.push({ jenis: "belum_diambil", jobId: job.id, pesan: `${job.perangkat} ${job.pelanggan} belum diambil ${hari} hari.` });
      }
    }
    if (janjiAktif(job.status) && job.janji_selesai && job.janji_selesai < hariIni) {
      hasil.push({
        jenis: "janji",
        jobId: job.id,
        pesan: `${namaPekerjaan(job)} lewat jadwal pengambilan ${selisihHari(job.janji_selesai, hariIni)} hari (${tanggalId(job.janji_selesai)}).`,
      });
    }
  }

  for (const job of jobs) {
    if (job.status === "batal") continue;
    const keluar = pengeluaranPekerjaan(job.id, transaksi) + modalStokPekerjaan(job.id, pemakaian);
    const tagihan = totalTagihan(job);
    const untung = tagihan - keluar;
    if (keluar > 0 && tagihan > 0 && untung < tagihan * 0.2) {
      hasil.push({
        jenis: "margin",
        jobId: job.id,
        pesan: `${namaPekerjaan(job)}: spare part ${rupiah(keluar)}, tagihan ${rupiah(tagihan)}, ${untung < 0 ? `rugi ${rupiah(-untung)}` : `untung hanya ${rupiah(untung)}`}.`,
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
    if (naik >= 30) hasil.push({ jenis: "tren", pesan: `Pengeluaran spare part minggu ini naik ${naik}%.` });
  }

  for (const u of peringatanUtang(transaksi, hariIni)) hasil.push({ jenis: "utang", pesan: u.pesan });

  return hasil;
}

export type Tindakan = Peringatan & { belumDiambil: boolean };

const URUTAN_TINDAKAN: Peringatan["jenis"][] = ["janji", "piutang", "belum_diambil", "utang", "margin", "tren"];

/** Peringatan untuk beranda: urut prioritas, satu baris per pekerjaan (spec beranda-peringatan: Daftar perlu ditindak). */
export function daftarTindakan(peringatan: Peringatan[]): Tindakan[] {
  const belumDiambil = new Set(peringatan.filter((p) => p.jenis === "belum_diambil").map((p) => p.jobId));
  const sudah = new Set<string>();
  return [...peringatan]
    .sort((a, b) => URUTAN_TINDAKAN.indexOf(a.jenis) - URUTAN_TINDAKAN.indexOf(b.jenis))
    .filter((p) => {
      if (!p.jobId) return true;
      if (sudah.has(p.jobId)) return false;
      sudah.add(p.jobId);
      return true;
    })
    .map((p) => ({ ...p, belumDiambil: Boolean(p.jobId) && belumDiambil.has(p.jobId) }));
}

/** Total untung pekerjaan yang selesai pada `bulan` (YYYY-MM), termasuk yang belum dibayar; batal tidak dihitung. */
export function untungServisBulan(jobs: Pekerjaan[], transaksi: TransaksiRingkas[], pemakaian: PemakaianStok[], bulan: string): number {
  return jobs
    .filter((j) => (j.status === "selesai" || j.status === "dibayar") && j.tanggal_selesai?.startsWith(bulan))
    .reduce((n, j) => n + untungPekerjaan(j, transaksi, pemakaian), 0);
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

/** Pesan penolakan pembayaran, atau null bila boleh dicatat (spec pembayaran-pekerjaan). */
export function tolakPembayaran(status: StatusPekerjaan, tagihan: number, sisa: number, nominal: number): string | null {
  if (status === "dibayar" || status === "batal") return "Pekerjaan ini sudah tidak menerima pembayaran.";
  if (tagihan <= 0) return "Isi tarif jasa atau harga spare part dulu sebelum mencatat pembayaran";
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
