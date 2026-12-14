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

export const KATEGORI_KELUAR = ["Sparepart", "Alat Kerja", "Bahan Habis Pakai", "Transport ke Lokasi", "Operasional"] as const;
export const KATEGORI_MASUK = ["Ongkos Servis", "Lainnya"] as const;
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
