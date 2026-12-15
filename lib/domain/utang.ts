import { rupiah, selisihHari } from "./uang";

export const BATAS_UTANG_HARI = 14;

/** Nilai checkbox "Belum dibayar (tempo)" dari form; pemasukan tidak pernah tempo. */
export const tempoDariForm = (tipe: "masuk" | "keluar", nilai: FormDataEntryValue | null) => tipe === "keluar" && nilai === "on";

export type TxUtang = {
  tanggal: string;
  total: number;
  tipe: "masuk" | "keluar";
  toko?: string | null;
  tempo?: boolean;
  tempo_lunas?: string | null;
  menunggu_konfirmasi: boolean;
};

/** Utang aktif = pengeluaran tempo yang belum dilunasi. */
export const utangAktif = (t: TxUtang) => t.tipe === "keluar" && Boolean(t.tempo) && !t.tempo_lunas && !t.menunggu_konfirmasi;

export function totalUtang(transaksi: TxUtang[]): number {
  return transaksi.filter(utangAktif).reduce((n, t) => n + t.total, 0);
}

/** Satu peringatan per toko bila utang tertuanya ≥ 14 hari (spec beranda-peringatan: Peringatan utang lama). */
export function peringatanUtang(transaksi: TxUtang[], hariIni: string): { toko: string; pesan: string }[] {
  const grup = new Map<string, { toko: string; total: number; tertua: string }>();
  for (const t of transaksi.filter(utangAktif)) {
    const nama = t.toko?.trim() || "toko tanpa nama";
    const kunci = nama.toLowerCase();
    const g = grup.get(kunci);
    if (!g) grup.set(kunci, { toko: nama, total: t.total, tertua: t.tanggal });
    else {
      g.total += t.total;
      if (t.tanggal < g.tertua) Object.assign(g, { tertua: t.tanggal, toko: nama });
    }
  }
  return [...grup.values()]
    .map((g) => ({ ...g, hari: selisihHari(g.tertua, hariIni) }))
    .filter((g) => g.hari >= BATAS_UTANG_HARI)
    .sort((a, b) => b.hari - a.hari)
    .map((g) => ({ toko: g.toko, pesan: `Utang ke ${g.toko} ${rupiah(g.total)}, sudah ${g.hari} hari belum dibayar.` }));
}
