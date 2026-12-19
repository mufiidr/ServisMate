import {
  hitungPeringatan,
  hitungRingkasanKeuntungan,
  janjiAktif,
  LABEL_STATUS,
  modalStokPekerjaan,
  pengeluaranPekerjaan,
  sisaTagihan,
  STATUS_AKTIF,
  totalTagihan,
  untungPekerjaan,
  type Pekerjaan,
  type PemakaianStok,
  type TransaksiRingkas,
} from "./pekerjaan";
import { diambilPribadi } from "./uang";
import { totalUtang } from "./utang";

/** Batas daftar rinci yang dikirim ke AI (spec asisten-ai: Konteks yang dikirim ke AI dibatasi). */
export const BATAS_KONTEKS = { pekerjaanAktif: 10, piutang: 5, margin: 5, stok: 10, peringatan: 10 } as const;
export const STOK_MENIPIS = 2;

export type RingkasanKeuangan = {
  pemasukan: number;
  pengeluaranUsaha: number;
  labaKas: number;
  diambilPribadi: number;
  utangKeToko: number;
  piutang: number;
  untungPekerjaan: number;
};

type InputKeuangan = {
  jobs: Pekerjaan[];
  transaksi: TransaksiRingkas[];
  pemakaian?: PemakaianStok[];
  /** YYYY-MM: arus kas hanya bulan ini. Piutang, utang, dan untung pekerjaan tetap dari seluruh transaksi. */
  bulan?: string;
};

/** Satu sumber angka untuk Beranda, Asisten AI, dan ekspor laporan. Draf (menunggu konfirmasi) tidak dihitung. */
export function ringkasKeuangan({ jobs, transaksi, pemakaian = [], bulan }: InputKeuangan): RingkasanKeuangan {
  const kas = bulan ? transaksi.filter((t) => t.tanggal.startsWith(bulan)) : transaksi;
  const r = hitungRingkasanKeuntungan(jobs, kas, pemakaian);
  return {
    pemasukan: r.pemasukan,
    pengeluaranUsaha: r.pengeluaran,
    labaKas: r.labaKas,
    diambilPribadi: diambilPribadi(kas),
    utangKeToko: totalUtang(transaksi),
    piutang: jobs.filter((j) => j.status === "selesai").reduce((n, j) => n + Math.max(sisaTagihan(j, transaksi), 0), 0),
    untungPekerjaan: bulan ? hitungRingkasanKeuntungan(jobs, transaksi, pemakaian).untungPekerjaan : r.untungPekerjaan,
  };
}

export type JobAsisten = Pekerjaan & { kerusakan: string | null; tanggal_masuk: string };
export type StokAsisten = { nama_item: string; qty_sisa: number; harga_beli: number };

type InputKonteks = {
  jobs: JobAsisten[];
  transaksi: TransaksiRingkas[];
  pemakaian?: PemakaianStok[];
  stok?: StokAsisten[];
  pertanyaanMenunggu?: number;
  hariIni: string;
};

/** Konteks ringkas untuk AI: total dari seluruh data, daftar rinci dibatasi agar prompt tidak tumbuh. */
export function konteksAsisten({ jobs, transaksi, pemakaian = [], stok = [], pertanyaanMenunggu = 0, hariIni }: InputKonteks) {
  const bulan = hariIni.slice(0, 7);
  const rinci = (j: JobAsisten) => ({
    pelanggan: j.pelanggan,
    perangkat: j.perangkat,
    kerusakan: j.kerusakan,
    status: LABEL_STATUS[j.status],
    tagihan: totalTagihan(j),
    sisa_tagihan: sisaTagihan(j, transaksi),
    untung: untungPekerjaan(j, transaksi, pemakaian),
    tanggal_masuk: j.tanggal_masuk,
    jadwal_pengambilan: j.janji_selesai ?? null,
  });

  const belanja: Record<string, number> = {};
  for (const t of transaksi) {
    if (t.tipe !== "keluar" || t.menunggu_konfirmasi || !t.tanggal.startsWith(bulan)) continue;
    belanja[t.kategori] = (belanja[t.kategori] ?? 0) + t.total;
  }

  const adaBiaya = (j: JobAsisten) => pengeluaranPekerjaan(j.id, transaksi) + modalStokPekerjaan(j.id, pemakaian) > 0;

  return {
    tanggal_hari_ini: hariIni,
    keuangan_seluruh_waktu: ringkasKeuangan({ jobs, transaksi, pemakaian }),
    keuangan_bulan_ini: ringkasKeuangan({ jobs, transaksi, pemakaian, bulan }),
    jumlah_pekerjaan: {
      total: jobs.length,
      sedang_dikerjakan: jobs.filter((j) => janjiAktif(j.status)).length,
      siap_diambil_belum_dibayar: jobs.filter((j) => j.status === "selesai").length,
      lunas: jobs.filter((j) => j.status === "dibayar").length,
      batal: jobs.filter((j) => j.status === "batal").length,
    },
    pekerjaan_aktif: jobs
      .filter((j) => janjiAktif(j.status))
      .sort((a, b) => a.tanggal_masuk.localeCompare(b.tanggal_masuk))
      .slice(0, BATAS_KONTEKS.pekerjaanAktif)
      .map(rinci),
    piutang_terbesar: jobs
      .filter((j) => j.status === "selesai" && sisaTagihan(j, transaksi) > 0)
      .sort((a, b) => sisaTagihan(b, transaksi) - sisaTagihan(a, transaksi))
      .slice(0, BATAS_KONTEKS.piutang)
      .map(rinci),
    margin_terendah: jobs
      .filter((j) => j.status !== "batal" && adaBiaya(j))
      .sort((a, b) => untungPekerjaan(a, transaksi, pemakaian) - untungPekerjaan(b, transaksi, pemakaian))
      .slice(0, BATAS_KONTEKS.margin)
      .map(rinci),
    belanja_per_kategori_bulan_ini: belanja,
    stok_menipis: stok
      .filter((s) => s.qty_sisa <= STOK_MENIPIS)
      .sort((a, b) => a.qty_sisa - b.qty_sisa)
      .slice(0, BATAS_KONTEKS.stok),
    jumlah_jenis_stok: stok.length,
    peringatan: hitungPeringatan(
      jobs.filter((j) => (STATUS_AKTIF as readonly string[]).includes(j.status)),
      transaksi,
      hariIni,
      pemakaian,
    )
      .slice(0, BATAS_KONTEKS.peringatan)
      .map((p) => p.pesan),
    pertanyaan_agen_menunggu: pertanyaanMenunggu,
  };
}
