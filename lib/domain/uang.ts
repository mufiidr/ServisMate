const formatter = new Intl.NumberFormat("id-ID");

/** 85000 -> "Rp85.000" (constitution P6). */
export function rupiah(nilai: number): string {
  return `${nilai < 0 ? "-" : ""}Rp${formatter.format(Math.abs(Math.round(nilai)))}`;
}

const formatTanggal = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** "2026-12-10" -> "10 Des 2026". */
export function tanggalId(iso: string): string {
  return formatTanggal.format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));
}

export const KATEGORI_KELUAR = ["Sparepart", "Alat Kerja", "Bahan Habis Pakai", "Transport ke Lokasi", "Operasional", "Ambil Pribadi"] as const;
/** Uang usaha yang dipakai sendiri: pengeluaran, tapi bukan biaya usaha (spec uang-pribadi). */
export const KATEGORI_PRIBADI = "Ambil Pribadi";
export const bukanPribadi = (t: { kategori: string }) => t.kategori !== KATEGORI_PRIBADI;

type TxKeluar = { total: number; tipe: "masuk" | "keluar"; kategori: string; menunggu_konfirmasi: boolean };
const jumlahKeluar = (tx: TxKeluar[], pribadi: boolean) =>
  tx.filter((t) => t.tipe === "keluar" && !t.menunggu_konfirmasi && bukanPribadi(t) !== pribadi).reduce((n, t) => n + t.total, 0);

/** Biaya usaha: pengeluaran final selain Ambil Pribadi. Dipakai semua laporan. */
export const pengeluaranUsaha = (tx: TxKeluar[]) => jumlahKeluar(tx, false);
export const diambilPribadi = (tx: TxKeluar[]) => jumlahKeluar(tx, true);

/** Pesan penolakan bila Ambil Pribadi dikaitkan ke pekerjaan (spec uang-pribadi), atau null. */
export const tolakKaitanPribadi = (kategori: string, jobId: string | null) =>
  kategori === KATEGORI_PRIBADI && jobId ? "Keperluan pribadi tidak bisa dikaitkan ke pekerjaan" : null;
/** Nilai kategori tersimpan tidak berubah; hanya yang tampil (spec pencatatan-transaksi: Kategori servis elektronik). */
export const labelKategori = (kategori: string) =>
  kategori === "Sparepart" ? "Spare Part" : kategori === KATEGORI_PRIBADI ? "Keperluan Pribadi" : kategori;
export const KATEGORI_MASUK = ["Ongkos Servis", "Lainnya"] as const;
export const METODE_BAYAR = ["tunai", "transfer", "qris"] as const;
export type MetodeBayar = (typeof METODE_BAYAR)[number];
export const LABEL_METODE: Record<MetodeBayar, string> = { tunai: "Tunai", transfer: "Transfer", qris: "QRIS" };

type TxMetode = {
  tanggal: string; total: number; tipe: "masuk" | "keluar"; menunggu_konfirmasi: boolean; metode?: MetodeBayar;
  tempo?: boolean; tempo_lunas?: string | null;
};

/** Uang bersih (masuk − keluar) bulan `bulan` (YYYY-MM) per kelompok Tunai dan Transfer/QRIS. Data lama tanpa metode = tunai. */
export function ringkasMetode(transaksi: TxMetode[], bulan: string): { tunai: number; nonTunai: number } {
  const hasil = { tunai: 0, nonTunai: 0 };
  for (const t of transaksi) {
    // Utang toko yang belum dilunasi belum mengeluarkan uang (design tambah-utang-toko).
    if (t.menunggu_konfirmasi || (t.tempo && !t.tempo_lunas) || !t.tanggal.startsWith(bulan)) continue;
    const nilai = t.tipe === "masuk" ? t.total : -t.total;
    if ((t.metode ?? "tunai") === "tunai") hasil.tunai += nilai;
    else hasil.nonTunai += nilai;
  }
  return hasil;
}

export const TEMPAT_BELANJA = ["Toko Sparepart", "Marketplace", "Toko Elektronik", "Bengkel Rekanan"] as const;

/** Tanggal hari ini (zona Asia/Jakarta) sebagai YYYY-MM-DD. */
export function hariIni(sekarang = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(sekarang);
}

export function tambahHari(iso: string, hari: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + hari);
  return d.toISOString().slice(0, 10);
}

export function selisihHari(dariIso: string, sampaiIso: string): number {
  return Math.round((Date.parse(`${sampaiIso}T00:00:00Z`) - Date.parse(`${dariIso}T00:00:00Z`)) / 86_400_000);
}
