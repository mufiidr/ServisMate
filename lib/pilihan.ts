import type { Catatan } from "@/lib/antrean";
import { namaPekerjaan, sisaTagihan, type Pekerjaan, type StatusPekerjaan, type TransaksiRingkas } from "@/lib/domain/pekerjaan";
import { labelKategori, rupiah } from "@/lib/domain/uang";

/** Salinan ringkas untuk mengisi form saat offline (spec catat-offline). Tanpa nomor telepon dan alamat. */
export type PilihanHp = {
  pekerjaan: { id: string; nama: string; status: StatusPekerjaan; sisa: number }[];
  stok: { id: string; nama_item: string; qty_sisa: number }[];
  keluar: string[];
  masuk: string[];
};

const KUNCI = "servismate-pilihan";
export const PILIHAN_KOSONG: PilihanHp = { pekerjaan: [], stok: [], keluar: [], masuk: [] };

export function susunPilihan(
  jobs: (Pekerjaan & { garansi_hingga?: string | null })[],
  transaksi: TransaksiRingkas[],
  stok: { id: string; nama_item: string; qty_sisa: number }[],
  kategori: { name: string; tipe: "masuk" | "keluar" }[],
  hariIni: string,
): PilihanHp {
  return {
    // Pekerjaan lunas hanya berguna untuk klaim garansi yang masih berlaku.
    pekerjaan: jobs
      .filter((j) => j.status !== "batal" && (j.status !== "dibayar" || (j.garansi_hingga ?? "") >= hariIni))
      .map((j) => ({ id: j.id, nama: namaPekerjaan(j), status: j.status, sisa: sisaTagihan(j, transaksi) })),
    stok: stok.map(({ id, nama_item, qty_sisa }) => ({ id, nama_item, qty_sisa })),
    keluar: kategori.filter((k) => k.tipe === "keluar").map((k) => k.name),
    masuk: kategori.filter((k) => k.tipe === "masuk").map((k) => k.name),
  };
}

export const simpanPilihan = (akun: string, pilihan: PilihanHp) => localStorage.setItem(KUNCI, JSON.stringify({ akun, pilihan }));
export const hapusPilihan = () => localStorage.removeItem(KUNCI);

/** Pekerjaan yang masih di antrean ikut bisa dipilih, dan pembayaran yang menunggu mengurangi sisanya. */
export function gabungAntrean(pilihan: PilihanHp, antrean: Catatan[]): PilihanHp {
  const dibayar = (id: string) =>
    antrean.filter((c) => c.jenis === "pembayaran" && !c.gagal && c.isi?.job_id === id).reduce((n, c) => n + Number(c.isi?.total ?? 0), 0);
  const baru = antrean
    .filter((c) => c.jenis === "pekerjaan" && c.isi && !pilihan.pekerjaan.some((j) => j.id === c.id))
    .map((c) => ({
      id: c.id,
      nama: namaPekerjaan({ perangkat: c.isi!.perangkat, pelanggan: c.isi!.pelanggan }),
      status: "diterima" as const,
      sisa: Number(c.isi!.tarif_jasa || 0) + Number(c.isi!.harga_sparepart || 0),
    }));
  return { ...pilihan, pekerjaan: [...baru.reverse(), ...pilihan.pekerjaan].map((j) => ({ ...j, sisa: Math.max(j.sisa - dibayar(j.id), 0) })) };
}

/** Pilihan milik `akun` dari HP ini; hanya berisi antrean bila salinannya milik akun lain. */
export function bacaPilihan(akun: string, antrean: Catatan[]): PilihanHp {
  let salinan: { akun: string; pilihan: PilihanHp } | null = null;
  try {
    salinan = JSON.parse(localStorage.getItem(KUNCI) ?? "null");
  } catch {
    // Salinan rusak: diganti saat online berikutnya.
  }
  return gabungAntrean(salinan?.akun === akun ? salinan.pilihan : PILIHAN_KOSONG, antrean);
}

/** Satu baris yang menjelaskan isi data di daftar tunggu. */
export function ringkasCatatan(c: Catatan, pilihan: PilihanHp): string {
  const isi = c.isi ?? {};
  const nama = pilihan.pekerjaan.find((j) => j.id === isi.job_id)?.nama;
  const uang = (n: string | undefined) => rupiah(Number(n) || 0);
  const gabung = (...bagian: (string | undefined)[]) => bagian.filter(Boolean).join(" · ");
  switch (c.jenis) {
    case "struk": return "Foto struk";
    case "manual": return gabung(`${isi.tipe === "masuk" ? "Pemasukan" : "Pengeluaran"} ${uang(isi.total)}`, labelKategori(isi.kategori), isi.toko, nama);
    case "pekerjaan": return `Pekerjaan baru: ${isi.perangkat} ${isi.pelanggan}`;
    case "pembayaran": return gabung(`Pembayaran ${uang(isi.total)}`, nama);
    case "garansi": return gabung(`Klaim garansi: ${isi.keluhan}`, nama);
    case "pakai_stok": return gabung(`Pakai ${pilihan.stok.find((s) => s.id === isi.stock_item_id)?.nama_item ?? "spare part"} × ${isi.qty}`, nama);
    case "stok": return `Tambah stok: ${isi.nama_item} × ${isi.qty_sisa}`;
    case "toko": return gabung(`Toko: ${isi.toko}`, labelKategori(isi.kategori));
    case "kategori": return `Kategori: ${isi.name}`;
    default: return c.teks ?? "";
  }
}
