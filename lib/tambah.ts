import "server-only";
import { persis } from "@/lib/agent/repo";
import type { denganPengguna } from "@/lib/supabase/server";
import { pathFotoValid } from "./domain/form-pekerjaan";
import { kategoriBawaan, periksaForm, type DataForm, type JenisForm } from "./domain/form-tambah";
import { sisaTagihan, tolakPakaiStok, tolakPembayaran, totalTagihan, type StatusPekerjaan, type TransaksiRingkas } from "./domain/pekerjaan";
import { hariIni, labelKategori, rupiah } from "./domain/uang";

/** `gangguan`: bukan penolakan, jadi kiriman yang sama boleh dicoba lagi. */
export type HasilTambah = { ok: boolean; pesan: string; gangguan?: boolean };
export type Supabase = Awaited<ReturnType<typeof denganPengguna>>["supabase"];
type Konteks = { supabase: Supabase; userId: string; id: string; tanggal: string };

const tolak = (pesan: string): HasilTambah => ({ ok: false, pesan });
const gangguan = (pesan: string): HasilTambah => ({ ok: false, pesan, gangguan: true });
const GAGAL = gangguan("Gagal menyimpan. Coba lagi.");
const TANPA_PEKERJAAN = tolak("Pekerjaan tidak ditemukan.");
const SEDANG_DIPROSES = gangguan("Data ini sedang disimpan. Coba lagi sebentar.");
const DITOLAK = tolak("Data ini tidak bisa disimpan. Periksa isinya.");

export const GAGAL_BACA_PEMBAYARAN = gangguan("Gagal membaca pembayaran pekerjaan ini. Belum ada yang diubah, coba lagi.");

/** Transaksi ringkas milik satu pekerjaan; null bila gagal dibaca, agar DP tidak dianggap Rp0. */
export async function transaksiPekerjaan(supabase: Supabase, jobId: string): Promise<TransaksiRingkas[] | null> {
  const { data, error } = await supabase
    .from("transactions")
    .select("tanggal, total, tipe, kategori, job_id, menunggu_konfirmasi")
    .eq("job_id", jobId);
  return error ? null : ((data ?? []) as TransaksiRingkas[]);
}

const baca = (supabase: Supabase, tabel: string, kolom: string, id: string) =>
  supabase.from(tabel).select(kolom).eq("id", id).maybeSingle() as unknown as Promise<{ data: Record<string, unknown> | null; error: unknown }>;

/**
 * Menyisipkan baris ber-ID dari HP. null = tersimpan. `bilaAda` = jawaban bila kiriman lain sudah menyisipkannya:
 * null untuk melanjutkan, SEDANG_DIPROSES bila langkah berikutnya tidak boleh dijalankan dua kali.
 */
async function sisip(supabase: Supabase, tabel: string, baris: { id: string } & Record<string, unknown>, bilaAda: HasilTambah | null = null): Promise<HasilTambah | null> {
  const { error } = await supabase.from(tabel).insert(baris);
  if (!error) return null;
  if (error.code === "23505") {
    const { data, error: e } = await baca(supabase, tabel, "id", baris.id);
    if (e) return GAGAL;
    return data ? bilaAda : DITOLAK;
  }
  // Kelas 22/23: nilainya ditolak database, mencoba lagi tidak akan berhasil.
  if (/^2[23]/.test(error.code ?? "")) return DITOLAK;
  console.error(`Gagal menyimpan ${tabel}:`, error.message);
  return GAGAL;
}

const TABEL: Record<Exclude<JenisForm, "toko">, string> = {
  pekerjaan: "jobs", pembayaran: "transactions", manual: "transactions", garansi: "warranty_claims",
  pakai_stok: "stock_usages", stok: "stock_items", kategori: "categories",
};

/** Menyimpan satu isian form. Aman dipanggil ulang dengan `id` yang sama (spec catat-offline). */
export async function tambahData(k: Omit<Konteks, "tanggal">, jenis: JenisForm, isi: unknown, waktu: Date): Promise<HasilTambah> {
  const ctx = { ...k, tanggal: hariIni(waktu) };
  const periksa = periksaForm(jenis, isi, ctx.tanggal);
  if ("pesan" in periksa) return tolak(periksa.pesan);
  let ada = false;
  if (jenis !== "toko") {
    const { data, error } = await baca(k.supabase, TABEL[jenis], "id", k.id);
    if (error) return GAGAL;
    ada = Boolean(data);
  }
  // Pembayaran yang sudah ada masih dicek: kiriman pertama bisa berhenti sebelum pekerjaannya ditandai lunas.
  if (ada && jenis !== "pembayaran") return { ok: true, pesan: "Data ini sudah tersimpan." };
  switch (jenis) {
    case "pekerjaan": return pekerjaan(ctx, periksa.data as DataForm["pekerjaan"]);
    case "pembayaran": return pembayaran(ctx, periksa.data as DataForm["pembayaran"], ada);
    case "manual": return manual(ctx, periksa.data as DataForm["manual"]);
    case "garansi": return garansi(ctx, periksa.data as DataForm["garansi"]);
    case "pakai_stok": return pakaiStok(ctx, periksa.data as DataForm["pakai_stok"]);
    case "stok": return (await sisip(k.supabase, "stock_items", { id: k.id, ...(periksa.data as DataForm["stok"]) })) ?? { ok: true, pesan: "Stok spare part ditambahkan." };
    case "toko": return toko(ctx, periksa.data as DataForm["toko"]);
    case "kategori": {
      const d = periksa.data as DataForm["kategori"];
      return (await sisip(k.supabase, "categories", { id: k.id, ...d, is_default: false })) ?? { ok: true, pesan: `Kategori "${d.name}" ditambahkan.` };
    }
  }
}

async function pekerjaan({ supabase, userId, id, tanggal }: Konteks, d: DataForm["pekerjaan"]): Promise<HasilTambah> {
  if (d.foto_perangkat && !pathFotoValid(d.foto_perangkat, userId)) return tolak("Foto perangkat tidak valid.");
  return (await sisip(supabase, "jobs", { id, ...d, tanggal_masuk: tanggal })) ?? { ok: true, pesan: "Pekerjaan tersimpan." };
}

/** DP atau cicilan pelanggan (spec pembayaran-pekerjaan). */
async function pembayaran({ supabase, id, tanggal }: Konteks, d: DataForm["pembayaran"], ada: boolean): Promise<HasilTambah> {
  const { job_id, total, metode } = d;
  const { data: job, error } = await supabase
    .from("jobs").select("id, status, tarif_jasa, harga_sparepart, pelanggan").eq("id", job_id).maybeSingle();
  if (error) return GAGAL;
  if (!job) return TANPA_PEKERJAAN;
  const tagihanJob = { id: job_id, tarif_jasa: job.tarif_jasa, harga_sparepart: job.harga_sparepart ?? 0 };

  if (!ada) {
    const tercatat = await transaksiPekerjaan(supabase, job_id);
    if (!tercatat) return GAGAL_BACA_PEMBAYARAN;
    const pesanTolak = tolakPembayaran(job.status as StatusPekerjaan, totalTagihan(tagihanJob), sisaTagihan(tagihanJob, tercatat), total);
    if (pesanTolak) {
      // Kiriman kembar bisa menyimpannya di antara dua pembacaan; itu bukan penolakan.
      const { data: kembar, error: e } = await baca(supabase, "transactions", "id", id);
      return e ? GAGAL : kembar ? SEDANG_DIPROSES : tolak(pesanTolak);
    }
    const gagal = await sisip(supabase, "transactions", {
      id, total, metode, tanggal: d.tanggal ?? tanggal, kategori: "Ongkos Servis", tipe: "masuk", job_id, input_method: "manual", toko: job.pelanggan,
    }, SEDANG_DIPROSES);
    if (gagal) return gagal;
  }

  // Cek ulang setelah insert agar dua pembayaran bersamaan tidak melebihi tagihan.
  const terbaru = await transaksiPekerjaan(supabase, job_id);
  // ok: true karena uangnya sudah tercatat; pesan gagal akan mengundang pencatatan kedua.
  if (!terbaru) return { ok: true, pesan: `Pembayaran ${rupiah(total)} tercatat, tetapi sisa tagihan belum bisa dicek. Muat ulang halaman.` };
  const sisa = sisaTagihan(tagihanJob, terbaru);
  // Hanya pembayaran baru yang boleh dibatalkan: kiriman ulang bisa datang lama setelah uangnya tercatat.
  if (sisa < 0 && !ada) {
    await supabase.from("transactions").delete().eq("id", id);
    return tolak(`Pembayaran melebihi sisa tagihan ${rupiah(Math.max(sisa + total, 0))}`);
  }
  if (sisa === 0 && job.status === "selesai") {
    const { data: diubah } = await supabase
      .from("jobs").update({ status: "dibayar" }).eq("id", job_id).eq("status", "selesai").select("id");
    if (diubah?.length) return { ok: true, pesan: `Pembayaran ${rupiah(total)} tercatat. Pekerjaan lunas.` };
  }
  return { ok: true, pesan: `Pembayaran ${rupiah(total)} tercatat. Sisa tagihan ${rupiah(Math.max(sisa, 0))}.` };
}

async function manual({ supabase, id }: Konteks, d: DataForm["manual"]): Promise<HasilTambah> {
  if (!kategoriBawaan(d.tipe).includes(d.kategori)) {
    const { data, error } = await supabase.from("categories").select("id").eq("name", d.kategori).eq("tipe", d.tipe).limit(1);
    if (error) return GAGAL;
    if (!data?.length) return tolak("Pilih kategori yang tersedia");
  }
  if (d.job_id) {
    const { data, error } = await baca(supabase, "jobs", "id", d.job_id);
    if (error) return GAGAL;
    if (!data) return TANPA_PEKERJAAN;
  }
  return (await sisip(supabase, "transactions", { id, ...d, input_method: "manual" })) ?? { ok: true, pesan: "Tersimpan." };
}

async function garansi({ supabase, id, tanggal }: Konteks, d: DataForm["garansi"]): Promise<HasilTambah> {
  const { job_id, keluhan, biaya_tambahan } = d;
  const { data: job, error } = await baca(supabase, "jobs", "id", job_id);
  if (error) return GAGAL;
  if (!job) return TANPA_PEKERJAAN;

  // Biaya dan rinciannya memakai ID klaim, supaya kiriman ulang melanjutkan yang belum tersimpan.
  const berbiaya = biaya_tambahan > 0;
  let gagal: HasilTambah | null = null;
  if (berbiaya) {
    gagal =
      (await sisip(supabase, "transactions", {
        id, tanggal, toko: "Klaim Garansi", total: biaya_tambahan, kategori: "Sparepart", tipe: "keluar", job_id, input_method: "manual", catatan: keluhan,
      })) ??
      (await sisip(supabase, "transaction_items", {
        id, transaction_id: id, nama_item: `Klaim Garansi: ${keluhan}`, qty: 1, harga: biaya_tambahan, subtotal: biaya_tambahan,
      }));
  }
  gagal ??= await sisip(supabase, "warranty_claims", { id, job_id, tanggal, keluhan, biaya_tambahan, transaction_id: berbiaya ? id : null });
  if (gagal) {
    // Biaya tanpa klaim akan memotong untung tanpa penjelasan.
    if (berbiaya) await supabase.from("transactions").delete().eq("id", id);
    return gagal;
  }
  return { ok: true, pesan: berbiaya ? "Klaim garansi dicatat & memotong untung pekerjaan ini." : "Klaim garansi dicatat." };
}

/** Pakai sparepart dari stok untuk pekerjaan (spec stok-sparepart). */
async function pakaiStok({ supabase, id }: Konteks, { job_id, stock_item_id, qty }: DataForm["pakai_stok"]): Promise<HasilTambah> {
  const [{ data: job, error: e1 }, { data: stok, error: e2 }] = await Promise.all([
    supabase.from("jobs").select("status").eq("id", job_id).maybeSingle(),
    supabase.from("stock_items").select("nama_item, qty_sisa, harga_beli").eq("id", stock_item_id).maybeSingle(),
  ]);
  if (e1 || e2) return GAGAL;
  if (!job) return TANPA_PEKERJAAN;
  if (!stok) return tolak("Stok ini sudah habis atau dihapus.");
  const lama = Number(stok.qty_sisa);
  const pesanTolak = tolakPakaiStok(job.status as StatusPekerjaan, stok.nama_item, lama, qty);
  if (pesanTolak) return tolak(pesanTolak);

  // Pemakaian dulu: bila kiriman terputus lalu diulang, stok tidak berkurang dua kali.
  const gagal = await sisip(supabase, "stock_usages", { id, job_id, stock_item_id, nama_item: stok.nama_item, qty, harga_beli: Number(stok.harga_beli) }, SEDANG_DIPROSES);
  if (gagal) return gagal;

  // Kunci optimistik pada qty_sisa; baris dihapus bila habis, mengikuti ubahQtyStok.
  const sisa = lama - qty;
  const { data: diubah, error } = sisa === 0
    ? await supabase.from("stock_items").delete().eq("id", stock_item_id).eq("qty_sisa", lama).select("id")
    : await supabase.from("stock_items").update({ qty_sisa: sisa, updated_at: new Date().toISOString() }).eq("id", stock_item_id).eq("qty_sisa", lama).select("id");
  if (error || !diubah?.length) {
    await supabase.from("stock_usages").delete().eq("id", id);
    return gangguan(error ? "Gagal memakai stok." : "Stok berubah. Muat ulang halaman.");
  }
  return { ok: true, pesan: `${stok.nama_item} × ${qty} dipakai untuk pekerjaan ini.` };
}

async function toko({ supabase, id }: Konteks, d: DataForm["toko"]): Promise<HasilTambah> {
  const { data: ada, error } = await supabase.from("category_rules").select("id").ilike("toko", persis(d.toko)).maybeSingle();
  if (error) return GAGAL;
  if (ada) {
    const { error: e } = await supabase.from("category_rules").update({ kategori: d.kategori, sumber: "manual" }).eq("id", ada.id);
    return e ? GAGAL : { ok: true, pesan: `Toko ${d.toko} diperbarui.` };
  }
  return (await sisip(supabase, "category_rules", { id, ...d, sumber: "manual" })) ?? { ok: true, pesan: `Lain kali ${d.toko} otomatis masuk ${labelKategori(d.kategori)}.` };
}
