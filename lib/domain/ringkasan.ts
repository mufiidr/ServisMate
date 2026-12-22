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
  untungServisBulan,
  type Pekerjaan,
  type PemakaianStok,
  type TransaksiRingkas,
} from "./pekerjaan";
import { diambilPribadi, rupiah, tambahHari } from "./uang";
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
  /** Seperti `bulan`, tetapi untuk rentang tanggal YYYY-MM-DD inklusif (dipakai ringkasan mingguan). */
  rentang?: { dari: string; sampai: string };
};

/** Satu sumber angka untuk Beranda, Asisten AI, ekspor laporan, dan ringkasan mingguan. Draf tidak dihitung. */
export function ringkasKeuangan({ jobs, transaksi, pemakaian = [], bulan, rentang }: InputKeuangan): RingkasanKeuangan {
  const kas = transaksi.filter(
    (t) => (!bulan || t.tanggal.startsWith(bulan)) && (!rentang || (t.tanggal >= rentang.dari && t.tanggal <= rentang.sampai)),
  );
  const r = hitungRingkasanKeuntungan(jobs, kas, pemakaian);
  return {
    pemasukan: r.pemasukan,
    pengeluaranUsaha: r.pengeluaran,
    labaKas: r.labaKas,
    diambilPribadi: diambilPribadi(kas),
    utangKeToko: totalUtang(transaksi),
    piutang: jobs.filter((j) => j.status === "selesai").reduce((n, j) => n + Math.max(sisaTagihan(j, transaksi), 0), 0),
    untungPekerjaan: bulan || rentang ? hitungRingkasanKeuntungan(jobs, transaksi, pemakaian).untungPekerjaan : r.untungPekerjaan,
  };
}

/** Senin s.d. Minggu dari minggu sebelum `hari` (YYYY-MM-DD, sudah zona WIB). */
export function mingguLalu(hari: string): { mulai: string; akhir: string } {
  const sejakSenin = (new Date(`${hari}T00:00:00Z`).getUTCDay() + 6) % 7;
  const mulai = tambahHari(hari, -sejakSenin - 7);
  return { mulai, akhir: tambahHari(mulai, 6) };
}

export type BarisRingkasanMingguan = {
  user_id: string;
  minggu_mulai: string;
  pendapatan: number;
  pengeluaran: number;
  untung: number;
  piutang: number;
  isi: { periode: string; ringkas: string };
};

type MilikPengguna = { user_id: string };

/** Satu baris ringkasan minggu lalu untuk setiap pengguna yang punya pekerjaan atau transaksi. */
export function susunRingkasanMingguan({
  jobs,
  transaksi,
  hari,
}: {
  jobs: (Pekerjaan & MilikPengguna)[];
  transaksi: (TransaksiRingkas & MilikPengguna)[];
  hari: string;
}): BarisRingkasanMingguan[] {
  const { mulai, akhir } = mingguLalu(hari);
  const pengguna = new Set([...jobs, ...transaksi].map((r) => r.user_id));
  return [...pengguna].map((user_id) => {
    const r = ringkasKeuangan({
      jobs: jobs.filter((j) => j.user_id === user_id),
      transaksi: transaksi.filter((t) => t.user_id === user_id),
      rentang: { dari: mulai, sampai: akhir },
    });
    return {
      user_id,
      minggu_mulai: mulai,
      pendapatan: r.pemasukan,
      pengeluaran: r.pengeluaranUsaha,
      untung: r.labaKas,
      piutang: r.piutang,
      isi: {
        periode: `${mulai} s.d. ${akhir}`,
        ringkas: `Pendapatan ${rupiah(r.pemasukan)}, pengeluaran usaha ${rupiah(r.pengeluaranUsaha)}, untung bersih ${rupiah(r.labaKas)}, piutang ${rupiah(r.piutang)}, diambil pribadi ${rupiah(r.diambilPribadi)}.`,
      },
    };
  });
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
    // untungPekerjaan selalu seluruh waktu, jadi tidak dikirim di bawah label bulan ini.
    keuangan_bulan_ini: { ...ringkasKeuangan({ jobs, transaksi, pemakaian, bulan }), untungPekerjaan: undefined },
    untung_servis_bulan_ini: untungServisBulan(jobs, transaksi, pemakaian, bulan),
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
