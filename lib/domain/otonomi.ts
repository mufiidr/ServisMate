/** Aturan otonomi (constitution P2): dihitung dari fakta, bukan dari klaim model. */

export type Keputusan = "yakin" | "ragu" | "berisiko";

export const BATAS_NOMINAL_BESAR = 1_000_000;
export const BATAS_CONFIDENCE = 0.75;

export type FaktaOtonomi = {
  sumber: "foto" | "chat";
  /** Aturan toko → kategori sudah pernah dipelajari (hanya relevan untuk foto). */
  aturanAda: boolean;
  /** Jumlah pekerjaan aktif yang dianggap cocok. 0 = tidak ada / stok. */
  jumlahKandidat: number;
  confidence: number;
  adaItemRagu: boolean;
  totalCocok: boolean;
  duplikat: boolean;
  total: number;
};

export function putuskan(f: FaktaOtonomi): Keputusan {
  if (f.duplikat || f.total >= BATAS_NOMINAL_BESAR) return "berisiko";
  if (f.jumlahKandidat !== 1) return "ragu";
  if (f.confidence < BATAS_CONFIDENCE || f.adaItemRagu || !f.totalCocok) return "ragu";
  if (f.sumber === "foto" && !f.aturanAda) return "ragu";
  return "yakin";
}

/** Subtotal item dijumlah lalu dibandingkan dengan total struk. Toleransi Rp1 untuk pembulatan. */
export function totalCocok(items: { subtotal: number }[], total: number): boolean {
  if (items.length === 0) return true;
  return Math.abs(items.reduce((n, i) => n + i.subtotal, 0) - total) <= 1;
}
