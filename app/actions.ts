"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { persis } from "@/lib/agent/repo";
import { dataContoh } from "@/lib/contoh";
import { FormPekerjaan, FormUbahPekerjaan, OngkosCek, pathFotoValid } from "@/lib/domain/form-pekerjaan";
import {
  bisaBatal, bisaTungguSparepart, rencanaBatal, sisaTagihan, STATUS_BERIKUTNYA, sudahDibayar, tolakPembayaran, tolakTagihanBaru,
  tolakJanji, totalTagihan, type StatusPekerjaan, type TransaksiRingkas, tolakPakaiStok } from "@/lib/domain/pekerjaan";
import { hariIni, KATEGORI_KELUAR, KATEGORI_MASUK, labelKategori, METODE_BAYAR, rupiah, tambahHari, tolakKaitanPribadi, type MetodeBayar } from "@/lib/domain/uang";
import { tempoDariForm } from "@/lib/domain/utang";
import { denganPengguna } from "@/lib/supabase/server";

export type HasilAksi = { ok: boolean; pesan: string } | null;

const teksOpsional = z.string().trim().max(200).optional().transform((s) => s || null);
const Metode = z.enum(METODE_BAYAR, "Pilih metode bayar").default("tunai");

type Supabase = Awaited<ReturnType<typeof denganPengguna>>["supabase"];

const GAGAL_BACA_PEMBAYARAN = { ok: false, pesan: "Gagal membaca pembayaran pekerjaan ini. Belum ada yang diubah, coba lagi." };

/** Transaksi ringkas milik satu pekerjaan; null bila gagal dibaca, agar DP tidak dianggap Rp0. */
async function transaksiPekerjaan(supabase: Supabase, jobId: string): Promise<TransaksiRingkas[] | null> {
  const { data, error } = await supabase
    .from("transactions")
    .select("tanggal, total, tipe, kategori, job_id, menunggu_konfirmasi")
    .eq("job_id", jobId);
  return error ? null : ((data ?? []) as TransaksiRingkas[]);
}

export async function buatPekerjaan(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const hasil = FormPekerjaan.safeParse(Object.fromEntries(form));
  if (!hasil.success) return { ok: false, pesan: hasil.error.issues[0].message };
  // Pekerjaan baru masuk hari ini (default kolom tanggal_masuk).
  const tolakJ = tolakJanji(hasil.data.janji_selesai, hariIni());
  if (tolakJ) return { ok: false, pesan: tolakJ };
  const { supabase, userId } = await denganPengguna();
  if (hasil.data.foto_perangkat && !pathFotoValid(hasil.data.foto_perangkat, userId)) {
    return { ok: false, pesan: "Foto perangkat tidak valid." };
  }
  const { data, error } = await supabase.from("jobs").insert(hasil.data).select("id").single();
  if (error) return { ok: false, pesan: "Gagal menyimpan pekerjaan. Coba lagi." };
  revalidatePath("/", "layout");
  redirect(`/pekerjaan/${data.id}${form.get("foto_gagal") ? "?foto=gagal" : ""}`);
}

/** `metode` wajib saat menandai lunas pekerjaan yang masih punya sisa tagihan. */
export async function majukanStatus(jobId: string, metode?: MetodeBayar): Promise<HasilAksi> {
  const id = z.uuid().parse(jobId);
  const { supabase } = await denganPengguna();
  const { data: job, error } = await supabase
    .from("jobs")
    .select("status, tarif_jasa, harga_sparepart, pelanggan")
    .eq("id", id)
    .single();
  if (error || !job) return { ok: false, pesan: "Pekerjaan tidak ditemukan." };
  const berikut = STATUS_BERIKUTNYA[job.status as StatusPekerjaan];
  if (!berikut) return { ok: false, pesan: job.status === "batal" ? "Pekerjaan sudah dibatalkan." : "Pekerjaan sudah lunas." };

  // Hanya sisa tagihan yang dicatat: DP/cicilan sudah tercatat sebagai pemasukan pekerjaan ini.
  const tercatat = berikut === "dibayar" ? await transaksiPekerjaan(supabase, id) : [];
  if (!tercatat) return GAGAL_BACA_PEMBAYARAN;
  const sisa = berikut === "dibayar"
    ? sisaTagihan({ id, tarif_jasa: job.tarif_jasa, harga_sparepart: job.harga_sparepart ?? 0 }, tercatat)
    : 0;
  if (sisa > 0 && !z.enum(METODE_BAYAR).safeParse(metode).success) return { ok: false, pesan: "Pilih metode bayar" };

  const hari = hariIni();
  const ubah: Record<string, unknown> = { status: berikut };
  if (berikut === "selesai") {
    ubah.tanggal_selesai = hari;
    ubah.garansi_hingga = tambahHari(hari, 30);
  }
  // Kunci optimistik pada status lama agar klik ganda tidak mencatat pemasukan dua kali.
  let { data: diubah, error: e2 } = await supabase.from("jobs").update(ubah).eq("id", id).eq("status", job.status).select("id");
  if (e2 && "garansi_hingga" in ubah) {
    const { garansi_hingga: _, ...ubahDasar } = ubah;
    void _;
    const retry = await supabase.from("jobs").update(ubahDasar).eq("id", id).eq("status", job.status).select("id");
    diubah = retry.data;
    e2 = retry.error;
  }
  if (e2) return { ok: false, pesan: "Gagal mengubah status." };
  if (!diubah?.length) return { ok: false, pesan: "Status sudah berubah. Muat ulang halaman." };

  if (sisa > 0) {
    const { error: e3 } = await supabase.from("transactions").insert({
      total: sisa, kategori: "Ongkos Servis", tipe: "masuk", job_id: id, input_method: "sistem", toko: job.pelanggan, metode,
    });
    if (e3) return { ok: false, pesan: "Status berubah, tetapi pemasukan gagal dicatat. Catat lewat Isi Manual." };
  }
  revalidatePath("/", "layout");
  return { ok: true, pesan: "Status diperbarui." };
}

/** Dikerjakan ⇄ Menunggu Sparepart (spec pekerjaan-servis: Menunggu sparepart). */
export async function tungguSparepart(jobId: string): Promise<HasilAksi> {
  const id = z.uuid().parse(jobId);
  const { supabase } = await denganPengguna();
  const { data: job } = await supabase.from("jobs").select("status").eq("id", id).maybeSingle();
  if (!job) return { ok: false, pesan: "Pekerjaan tidak ditemukan." };
  if (!bisaTungguSparepart(job.status as StatusPekerjaan)) return { ok: false, pesan: "Hanya pekerjaan yang sedang dikerjakan." };
  const { data: diubah, error } = await supabase
    .from("jobs").update({ status: "menunggu_sparepart" }).eq("id", id).eq("status", job.status).select("id");
  if (error) return { ok: false, pesan: "Gagal mengubah status." };
  if (!diubah?.length) return { ok: false, pesan: "Status sudah berubah. Muat ulang halaman." };
  revalidatePath("/", "layout");
  return { ok: true, pesan: "Status diperbarui." };
}

/** Batal dengan ongkos cek opsional; tagihan menjadi sebesar ongkos cek (design.md keputusan 3). */
export async function batalkanPekerjaan(jobId: string, ongkosCek: unknown): Promise<HasilAksi> {
  const id = z.uuid().safeParse(jobId);
  if (!id.success) return { ok: false, pesan: "Pekerjaan tidak valid." };
  const ongkos = OngkosCek.safeParse(ongkosCek === "" || ongkosCek == null ? 0 : ongkosCek);
  if (!ongkos.success) return { ok: false, pesan: ongkos.error.issues[0].message };

  const { supabase } = await denganPengguna();
  const { data: job } = await supabase.from("jobs").select("status, pelanggan").eq("id", id.data).maybeSingle();
  if (!job) return { ok: false, pesan: "Pekerjaan tidak ditemukan." };
  if (!bisaBatal(job.status as StatusPekerjaan)) return { ok: false, pesan: "Pekerjaan ini tidak bisa dibatalkan." };
  const tercatat = await transaksiPekerjaan(supabase, id.data);
  if (!tercatat) return GAGAL_BACA_PEMBAYARAN;

  // Kunci optimistik pada status lama agar klik ganda tidak mencatat ongkos cek dua kali.
  const { data: diubah, error } = await supabase
    .from("jobs")
    .update({ status: "batal", tarif_jasa: ongkos.data, harga_sparepart: 0 })
    .eq("id", id.data)
    .eq("status", job.status)
    .select("id");
  if (error) return { ok: false, pesan: "Gagal membatalkan pekerjaan." };
  if (!diubah?.length) return { ok: false, pesan: "Status sudah berubah. Muat ulang halaman." };

  const { masuk, kembali } = rencanaBatal(ongkos.data, sudahDibayar(id.data, tercatat));
  if (masuk > 0) {
    const { error: e2 } = await supabase.from("transactions").insert({
      total: masuk, kategori: "Ongkos Servis", tipe: "masuk", job_id: id.data, input_method: "sistem", toko: job.pelanggan,
    });
    if (e2) return { ok: false, pesan: "Pekerjaan dibatalkan, tetapi ongkos cek gagal dicatat. Catat lewat Isi Manual." };
  }
  if (kembali > 0) {
    // Tanpa job_id: untung pekerjaan batal tetap = ongkos cek − pengeluaran (design.md keputusan 4).
    const { error: e3 } = await supabase.from("transactions").insert({
      total: kembali, kategori: "Pengembalian ke Pelanggan", tipe: "keluar", job_id: null, input_method: "sistem", toko: job.pelanggan,
    });
    if (e3) return { ok: false, pesan: `Pekerjaan dibatalkan. Kembalikan ${rupiah(kembali)} ke pelanggan, lalu catat lewat Isi Manual.` };
    revalidatePath("/", "layout");
    return { ok: true, pesan: `Pekerjaan dibatalkan. Kembalikan ${rupiah(kembali)} ke pelanggan.` };
  }
  revalidatePath("/", "layout");
  return { ok: true, pesan: "Pekerjaan dibatalkan." };
}

const FormPembayaran = z.object({
  job_id: z.uuid("Pekerjaan tidak valid"),
  total: z.coerce.number().int("Nominal harus angka bulat").positive("Nominal harus lebih dari 0"),
  metode: Metode,
  tanggal: z.union([z.iso.date("Tanggal tidak valid"), z.literal("")]).optional().transform((s) => s || hariIni()),
});

/** DP atau cicilan pelanggan (spec pembayaran-pekerjaan). */
export async function catatPembayaran(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const hasil = FormPembayaran.safeParse(Object.fromEntries(form));
  if (!hasil.success) return { ok: false, pesan: hasil.error.issues[0].message };
  const { job_id, total, metode, tanggal } = hasil.data;

  const { supabase } = await denganPengguna();
  const { data: job } = await supabase
    .from("jobs").select("id, status, tarif_jasa, harga_sparepart, pelanggan").eq("id", job_id).maybeSingle();
  if (!job) return { ok: false, pesan: "Pekerjaan tidak ditemukan." };
  const tagihanJob = { id: job_id, tarif_jasa: job.tarif_jasa, harga_sparepart: job.harga_sparepart ?? 0 };
  const tercatat = await transaksiPekerjaan(supabase, job_id);
  if (!tercatat) return GAGAL_BACA_PEMBAYARAN;
  const sisa = sisaTagihan(tagihanJob, tercatat);
  const tolak = tolakPembayaran(job.status as StatusPekerjaan, totalTagihan(tagihanJob), sisa, total);
  if (tolak) return { ok: false, pesan: tolak };

  const { data: tx, error } = await supabase
    .from("transactions")
    .insert({ total, metode, tanggal, kategori: "Ongkos Servis", tipe: "masuk", job_id, input_method: "manual", toko: job.pelanggan })
    .select("id")
    .single();
  if (error || !tx) return { ok: false, pesan: "Gagal menyimpan pembayaran. Coba lagi." };

  // Cek ulang setelah insert agar dua pembayaran bersamaan tidak melebihi tagihan (design.md keputusan 2).
  const terbaru = await transaksiPekerjaan(supabase, job_id);
  if (!terbaru) {
    // ok: true karena uangnya sudah tercatat; pesan gagal akan mengundang pencatatan kedua.
    revalidatePath("/", "layout");
    return { ok: true, pesan: `Pembayaran ${rupiah(total)} tercatat, tetapi sisa tagihan belum bisa dicek. Muat ulang halaman.` };
  }
  const sisaBaru = sisaTagihan(tagihanJob, terbaru);
  if (sisaBaru < 0) {
    await supabase.from("transactions").delete().eq("id", tx.id);
    return { ok: false, pesan: `Pembayaran melebihi sisa tagihan ${rupiah(Math.max(sisaBaru + total, 0))}` };
  }

  let pesan = `Pembayaran ${rupiah(total)} tercatat. Sisa tagihan ${rupiah(sisaBaru)}.`;
  if (sisaBaru === 0 && job.status === "selesai") {
    const { data: diubah } = await supabase
      .from("jobs").update({ status: "dibayar" }).eq("id", job_id).eq("status", "selesai").select("id");
    if (diubah?.length) pesan = `Pembayaran ${rupiah(total)} tercatat. Pekerjaan lunas.`;
  }
  revalidatePath("/", "layout");
  return { ok: true, pesan };
}

const FormCatatCepat = z.object({
  tipe: z.enum(["keluar", "masuk"]),
  total: z.coerce.number().int().positive("Nominal harus lebih dari 0"),
  toko: teksOpsional,
  kategori: z.string().trim().min(1, "Pilih kategori yang tersedia").max(60),
  tanggal: z.iso.date("Tanggal tidak valid"),
  job_id: z.union([z.uuid(), z.literal("")]).transform((s) => s || null),
  metode: Metode,
});

export async function catatCepat(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const hasil = FormCatatCepat.safeParse(Object.fromEntries(form));
  if (!hasil.success) return { ok: false, pesan: hasil.error.issues[0].message };
  const tolakP = tolakKaitanPribadi(hasil.data.kategori, hasil.data.job_id);
  if (tolakP) return { ok: false, pesan: tolakP };
  const { supabase } = await denganPengguna();
  const bawaan = hasil.data.tipe === "keluar" ? (KATEGORI_KELUAR as readonly string[]) : KATEGORI_MASUK;
  if (!bawaan.includes(hasil.data.kategori)) {
    const { data: kustom } = await supabase
      .from("categories")
      .select("id")
      .eq("name", hasil.data.kategori)
      .eq("tipe", hasil.data.tipe)
      .maybeSingle();
    if (!kustom) return { ok: false, pesan: "Pilih kategori yang tersedia" };
  }
  const tempo = tempoDariForm(hasil.data.tipe, form.get("tempo"));
  const { error } = await supabase.from("transactions").insert({ ...hasil.data, tempo, input_method: "manual" });
  if (error) return { ok: false, pesan: "Gagal menyimpan. Coba lagi." };
  revalidatePath("/", "layout");
  return { ok: true, pesan: "Tersimpan." };
}

export async function jawabPertanyaan(pertanyaanId: string, nilai: string): Promise<HasilAksi> {
  const id = z.uuid().parse(pertanyaanId);
  const { supabase } = await denganPengguna();
  const { data: q } = await supabase
    .from("agent_questions")
    .select("id, jenis, status, pilihan, transaction_id, transactions(toko, kategori)")
    .eq("id", id)
    .single();
  if (!q || q.status !== "menunggu") return { ok: false, pesan: "Pertanyaan sudah dijawab." };

  const pilihanSah = (q.pilihan as { nilai: string; label: string }[]).some((p) => p.nilai === nilai) || /^job:[0-9a-f-]{36}$/.test(nilai);
  if (!pilihanSah) return { ok: false, pesan: "Pilihan tidak valid." };

  if (nilai === "batal") {
    // Dihapus atas persetujuan eksplisit teknisi (constitution P2).
    const { error } = await supabase.from("transactions").delete().eq("id", q.transaction_id);
    if (error) return { ok: false, pesan: "Gagal membatalkan." };
    revalidatePath("/", "layout");
    return { ok: true, pesan: "Dibatalkan. Struk tidak dicatat." };
  }

  const ubah: Record<string, unknown> = { menunggu_konfirmasi: false };
  let label = "Tetap disimpan";
  const tolakP = tolakKaitanPribadi((q.transactions as unknown as { kategori: string } | null)?.kategori ?? "", nilai.startsWith("job:") ? nilai : null);
  if (tolakP) return { ok: false, pesan: tolakP };
  if (nilai.startsWith("job:")) {
    const jobId = nilai.slice(4);
    const { data: job } = await supabase.from("jobs").select("id, perangkat, pelanggan").eq("id", jobId).maybeSingle();
    if (!job) return { ok: false, pesan: "Pekerjaan tidak ditemukan." };
    ubah.job_id = job.id;
    label = `Servis ${job.perangkat} ${job.pelanggan}`;
  } else if (nilai === "stok") {
    ubah.job_id = null;
    label = "Stok spare part";
  }

  const tx = q.transactions as unknown as { toko: string | null; kategori: string } | null;
  const r1 = await supabase.from("transactions").update(ubah).eq("id", q.transaction_id);
  const r2 = await supabase.from("agent_questions").update({ status: "dijawab", jawaban: nilai }).eq("id", id);
  const r3 = await supabase
    .from("agent_steps")
    .update({ aksi: `Dikonfirmasi: ${label}`, selesai: true })
    .eq("transaction_id", q.transaction_id)
    .eq("selesai", false);
  if (r1.error || r2.error || r3.error) return { ok: false, pesan: "Gagal menyimpan jawaban." };

  let pesan = "Oke, tersimpan.";
  if (tx?.toko && q.jenis !== "duplikat") {
    const { data: ada } = await supabase.from("category_rules").select("id").ilike("toko", persis(tx.toko)).maybeSingle();
    if (!ada) await supabase.from("category_rules").insert({ toko: tx.toko, kategori: tx.kategori });
    pesan = `Oke, lain kali ${tx.toko} otomatis masuk ${labelKategori(tx.kategori)}.`;
  }
  revalidatePath("/", "layout");
  return { ok: true, pesan };
}

async function masukkanContohKeDb() {
  const { supabase } = await denganPengguna();
  const { jobs, transaksi, stok, pemakaian, aturan } = dataContoh(hariIni());

  const barisJobsLengkap = jobs.map(({ kunci: _, ...baris }) => {
    void _;
    return baris;
  });

  let { data: baru, error } = await supabase.from("jobs").insert(barisJobsLengkap).select("id");
  if (error) {
    // Fallback bila proyek Supabase belum menjalankan migrasi 20261214000000_fitur_lengkap.sql (kolom garansi_hingga belum ada).
    const barisJobsDasar = jobs.map(
      ({ pelanggan, no_hp, perangkat, kerusakan, status, tarif_jasa, tanggal_masuk, tanggal_selesai }) => ({
        pelanggan,
        no_hp,
        perangkat,
        kerusakan,
        status,
        tarif_jasa,
        tanggal_masuk,
        tanggal_selesai,
      }),
    );
    const retry = await supabase.from("jobs").insert(barisJobsDasar).select("id");
    baru = retry.data;
    error = retry.error;
  }

  if (error || !baru) {
    console.error("isiDataContoh jobs:", error?.message);
    return { ok: false, pesan: "Gagal mengisi data contoh." };
  }
  const idJob = Object.fromEntries(jobs.map((j, i) => [j.kunci, baru[i].id as string]));

  for (const t of transaksi) {
    const { data: tx, error: e } = await supabase
      .from("transactions")
      .insert({
        tanggal: t.tanggal,
        toko: t.toko,
        total: t.total,
        kategori: t.kategori,
        tipe: t.tipe,
        job_id: t.job ? idJob[t.job] : null,
        input_method: t.input_method,
        metode: "metode" in t ? t.metode : "tunai",
        tempo: "tempo" in t ? t.tempo : false,
      })
      .select("id")
      .single();
    if (e || !tx) {
      console.error("isiDataContoh transaksi:", e?.message);
      return { ok: false, pesan: "Sebagian data contoh gagal dibuat." };
    }
    if (t.item) {
      await supabase.from("transaction_items").insert({
        transaction_id: tx.id,
        nama_item: t.item,
        qty: 1,
        harga: t.total,
        subtotal: t.total,
      });
    }
    if (t.langkah.length > 0) {
      await supabase.from("agent_steps").insert(
        t.langkah.map((aksi, idx) => ({
          transaction_id: tx.id,
          urutan: idx + 1,
          aksi,
          selesai: true,
        })),
      );
    }
  }

  const idStok = new Map<string, string>();
  for (const s of stok) {
    const { data: st, error: stokErr } = await supabase
      .from("stock_items")
      .insert({ nama_item: s.nama_item, qty_sisa: s.qty_sisa, harga_beli: s.harga_beli })
      .select("id")
      .single();
    if (stokErr || !st) break;
    idStok.set(s.nama_item, st.id as string);
  }
  for (const p of pemakaian) {
    // Gagal diam-diam bila migrasi stock_usages belum dijalankan; data contoh lain tetap terisi.
    await supabase.from("stock_usages").insert({
      job_id: idJob[p.job], stock_item_id: idStok.get(p.nama_item) ?? null, nama_item: p.nama_item, qty: p.qty, harga_beli: p.harga_beli,
    });
  }
  for (const a of aturan) {
    const { data: ada } = await supabase.from("category_rules").select("id").ilike("toko", persis(a.toko)).maybeSingle();
    if (!ada) await supabase.from("category_rules").insert({ toko: a.toko, kategori: a.kategori, sumber: "contoh" });
  }

  revalidatePath("/", "layout");
  return { ok: true, pesan: "Data contoh terisi." };
}

export async function isiDataContoh(): Promise<HasilAksi> {
  const { supabase } = await denganPengguna();
  const { count } = await supabase.from("jobs").select("id", { count: "exact", head: true });
  if (count) return { ok: false, pesan: "Data contoh hanya bisa diisi saat belum ada pekerjaan." };
  return masukkanContohKeDb();
}

export async function resetDanIsiDataContoh(): Promise<HasilAksi> {
  const { supabase, userId } = await denganPengguna();
  // stock_usages di Postgres ikut terhapus lewat cascade jobs; mock tidak punya cascade.
  for (const tabel of ["agent_questions", "warranty_claims", "transactions", "stock_usages", "jobs", "stock_items", "category_rules"]) {
    const { error } = await supabase.from(tabel).delete().eq("user_id", userId);
    // PGRST205/42P01 = tabel belum ada karena migrasinya belum dijalankan: tidak ada yang perlu dihapus.
    if (error && !["PGRST205", "42P01"].includes(error.code)) {
      revalidatePath("/", "layout");
      return { ok: false, pesan: "Gagal mengisi ulang data contoh. Sebagian data mungkin sudah terhapus. Coba lagi." };
    }
  }
  return masukkanContohKeDb();
}

const FormKlaimGaransi = z.object({
  job_id: z.uuid("Pekerjaan tidak valid"),
  keluhan: z.string().trim().min(2, "Keluhan garansi wajib diisi").max(200),
  biaya_tambahan: z.coerce.number().int("Biaya harus angka bulat").min(0, "Biaya tidak boleh negatif"),
});

export async function catatKlaimGaransi(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const parsed = FormKlaimGaransi.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, pesan: parsed.error.issues[0].message };
  const { job_id, keluhan, biaya_tambahan } = parsed.data;
  const { supabase } = await denganPengguna();

  const { data: job } = await supabase.from("jobs").select("id, pelanggan, perangkat").eq("id", job_id).maybeSingle();
  if (!job) return { ok: false, pesan: "Pekerjaan tidak ditemukan." };

  let transactionId: string | null = null;
  if (biaya_tambahan > 0) {
    const { data: tx, error: txErr } = await supabase
      .from("transactions")
      .insert({
        tanggal: hariIni(),
        toko: "Klaim Garansi",
        total: biaya_tambahan,
        kategori: "Sparepart",
        tipe: "keluar",
        job_id,
        input_method: "manual",
        catatan: keluhan,
      })
      .select("id")
      .single();
    if (txErr || !tx) return { ok: false, pesan: "Gagal mencatat biaya garansi." };
    transactionId = tx.id as string;
    await supabase.from("transaction_items").insert({
      transaction_id: transactionId,
      nama_item: `Klaim Garansi: ${keluhan}`,
      qty: 1,
      harga: biaya_tambahan,
      subtotal: biaya_tambahan,
    });
  }

  const { error } = await supabase.from("warranty_claims").insert({
    job_id,
    tanggal: hariIni(),
    keluhan,
    biaya_tambahan,
    transaction_id: transactionId,
  });
  if (error) return { ok: false, pesan: "Gagal menyimpan klaim garansi." };

  revalidatePath("/", "layout");
  return {
    ok: true,
    pesan: biaya_tambahan > 0 ? "Klaim garansi dicatat & memotong untung pekerjaan ini." : "Klaim garansi dicatat.",
  };
}

const FormAturan = z.object({
  toko: z.string().trim().min(2, "Nama toko wajib diisi").max(80),
  kategori: z.string().trim().min(1, "Kategori wajib dipilih").max(60),
});

export async function tambahAturanKategori(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const parsed = FormAturan.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, pesan: parsed.error.issues[0].message };
  const { supabase } = await denganPengguna();
  const { data: ada } = await supabase.from("category_rules").select("id").ilike("toko", persis(parsed.data.toko)).maybeSingle();
  if (ada) {
    await supabase.from("category_rules").update({ kategori: parsed.data.kategori, sumber: "manual" }).eq("id", ada.id);
    revalidatePath("/", "layout");
    return { ok: true, pesan: `Toko ${parsed.data.toko} diperbarui.` };
  }
  const { error } = await supabase.from("category_rules").insert({
    toko: parsed.data.toko,
    kategori: parsed.data.kategori,
    sumber: "manual",
  });
  if (error) return { ok: false, pesan: "Gagal menambah toko." };
  revalidatePath("/", "layout");
  return { ok: true, pesan: `Lain kali ${parsed.data.toko} otomatis masuk ${labelKategori(parsed.data.kategori)}.` };
}

export async function hapusAturanKategori(id: string): Promise<HasilAksi> {
  const validId = z.uuid().parse(id);
  const { supabase } = await denganPengguna();
  const { error } = await supabase.from("category_rules").delete().eq("id", validId);
  if (error) return { ok: false, pesan: "Gagal menghapus toko." };
  revalidatePath("/", "layout");
  return { ok: true, pesan: "Toko dihapus." };
}

const FormKategori = z.object({
  name: z.string().trim().min(2, "Nama kategori wajib diisi").max(40),
  tipe: z.enum(["keluar", "masuk"]),
});

export async function tambahKategoriKustom(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const parsed = FormKategori.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, pesan: parsed.error.issues[0].message };
  const bawaan = parsed.data.tipe === "keluar" ? (KATEGORI_KELUAR as readonly string[]) : KATEGORI_MASUK;
  if (bawaan.some((k) => k.toLowerCase() === parsed.data.name.toLowerCase())) {
    return { ok: false, pesan: "Kategori bawaan tersebut sudah tersedia." };
  }
  const { supabase } = await denganPengguna();
  const { error } = await supabase.from("categories").insert({
    name: parsed.data.name,
    tipe: parsed.data.tipe,
    is_default: false,
  });
  if (error) return { ok: false, pesan: "Gagal menambah kategori." };
  revalidatePath("/", "layout");
  return { ok: true, pesan: `Kategori "${parsed.data.name}" ditambahkan.` };
}

export async function hapusKategoriKustom(id: string): Promise<HasilAksi> {
  const validId = z.uuid().parse(id);
  const { supabase } = await denganPengguna();
  const { error } = await supabase.from("categories").delete().eq("id", validId);
  if (error) return { ok: false, pesan: "Gagal menghapus kategori." };
  revalidatePath("/", "layout");
  return { ok: true, pesan: "Kategori dihapus." };
}

const FormStok = z.object({
  nama_item: z.string().trim().min(2, "Nama spare part wajib diisi").max(80),
  qty_sisa: z.coerce.number().int().min(1, "Jumlah minimal 1"),
  harga_beli: z.coerce.number().int().min(0, "Harga beli tidak negatif"),
});

export async function tambahStok(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const parsed = FormStok.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, pesan: parsed.error.issues[0].message };
  const { supabase } = await denganPengguna();
  const { error } = await supabase.from("stock_items").insert(parsed.data);
  if (error) return { ok: false, pesan: "Gagal menyimpan stok." };
  revalidatePath("/", "layout");
  return { ok: true, pesan: "Stok spare part ditambahkan." };
}

export async function ubahQtyStok(id: string, delta: number): Promise<HasilAksi> {
  const validId = z.uuid().parse(id);
  const { supabase } = await denganPengguna();
  const { data: item } = await supabase.from("stock_items").select("qty_sisa").eq("id", validId).maybeSingle();
  if (!item) return { ok: false, pesan: "Stok tidak ditemukan." };
  const baru = Math.max(0, Number(item.qty_sisa) + delta);
  if (baru === 0) {
    await supabase.from("stock_items").delete().eq("id", validId);
  } else {
    await supabase.from("stock_items").update({ qty_sisa: baru, updated_at: new Date().toISOString() }).eq("id", validId);
  }
  revalidatePath("/", "layout");
  return { ok: true, pesan: baru === 0 ? "Stok habis dan dihapus." : "Jumlah stok diperbarui." };
}

export async function ubahPekerjaan(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const parsed = FormUbahPekerjaan.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, pesan: parsed.error.issues[0].message };

  const { id, status, tarif_jasa, harga_sparepart, ...data } = parsed.data;
  const { supabase, userId } = await denganPengguna();
  if (data.foto_perangkat && !pathFotoValid(data.foto_perangkat, userId)) {
    return { ok: false, pesan: "Foto perangkat tidak valid." };
  }
  const { data: lama } = await supabase
    .from("jobs")
    .select("status, tanggal_selesai, foto_perangkat, tanggal_masuk")
    .eq("id", id)
    .maybeSingle();
  if (!lama) return { ok: false, pesan: "Pekerjaan tidak ditemukan." };
  const tolakJ = tolakJanji(data.janji_selesai, lama.tanggal_masuk);
  if (tolakJ) return { ok: false, pesan: tolakJ };

  // Form tanpa foto baru tidak menghapus foto lama.
  const patch: Record<string, unknown> = { ...data, foto_perangkat: data.foto_perangkat ?? lama.foto_perangkat };

  // Lunas dan Batal sudah mencatat pemasukan: status dan tagihannya dikunci.
  if (lama.status !== "dibayar" && lama.status !== "batal") {
    const tercatat = await transaksiPekerjaan(supabase, id);
    if (!tercatat) return GAGAL_BACA_PEMBAYARAN;
    const tolak = tolakTagihanBaru(tarif_jasa + harga_sparepart, sudahDibayar(id, tercatat));
    if (tolak) return { ok: false, pesan: tolak };
    const hari = hariIni();
    const statusBaru = status ?? lama.status;
    Object.assign(patch, { status: statusBaru, tarif_jasa, harga_sparepart });
    if (statusBaru !== "selesai") {
      patch.tanggal_selesai = null;
      patch.garansi_hingga = null;
    } else if (!lama.tanggal_selesai) {
      patch.tanggal_selesai = hari;
      patch.garansi_hingga = tambahHari(hari, 30);
    }
  }

  let { error } = await supabase.from("jobs").update(patch).eq("id", id);
  if (error && "garansi_hingga" in patch) {
    const { garansi_hingga: _, ...patchDasar } = patch;
    void _;
    const retry = await supabase.from("jobs").update(patchDasar).eq("id", id);
    error = retry.error;
  }
  if (error) return { ok: false, pesan: "Gagal memperbarui pekerjaan." };

  revalidatePath("/", "layout");
  return { ok: true, pesan: "Pekerjaan diperbarui." };
}

export async function hapusPekerjaan(jobId: string, arahkanKeDaftar = false): Promise<HasilAksi> {
  const validId = z.uuid().safeParse(jobId);
  if (!validId.success) return { ok: false, pesan: "Pekerjaan tidak valid." };
  const { supabase } = await denganPengguna();
  const { error } = await supabase.from("jobs").delete().eq("id", validId.data);
  if (error) return { ok: false, pesan: "Gagal menghapus pekerjaan." };
  revalidatePath("/", "layout");
  if (arahkanKeDaftar) redirect("/pekerjaan");
  return { ok: true, pesan: "Pekerjaan dihapus." };
}

const FormUbahTransaksi = z.object({
  id: z.uuid("Transaksi tidak valid"),
  tipe: z.enum(["keluar", "masuk"]),
  total: z.coerce.number().int("Nominal harus angka bulat").positive("Nominal harus lebih dari 0"),
  toko: teksOpsional,
  kategori: z.string().trim().min(1, "Pilih kategori yang tersedia").max(60),
  tanggal: z.iso.date("Tanggal tidak valid"),
  job_id: z.union([z.uuid(), z.literal("")]).transform((s) => s || null),
  status: z.enum(["ok", "perlu_dicek"]).default("ok"),
  catatan: teksOpsional,
  metode: Metode,
});

export async function ubahTransaksi(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const parsed = FormUbahTransaksi.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, pesan: parsed.error.issues[0].message };

  const { id, tipe, total, toko, kategori, tanggal, job_id, status, catatan, metode } = parsed.data;
  const tolakP = tolakKaitanPribadi(kategori, job_id);
  if (tolakP) return { ok: false, pesan: tolakP };
  const { supabase } = await denganPengguna();

  const bawaan = tipe === "keluar" ? (KATEGORI_KELUAR as readonly string[]) : KATEGORI_MASUK;
  if (!bawaan.includes(kategori)) {
    const { data: kustom } = await supabase
      .from("categories")
      .select("id")
      .eq("name", kategori)
      .eq("tipe", tipe)
      .maybeSingle();
    if (!kustom) return { ok: false, pesan: "Pilih kategori yang tersedia" };
  }

  const patch: Record<string, unknown> = {
    tipe,
    total,
    toko,
    kategori,
    tanggal,
    job_id,
    status,
    catatan,
    metode,
    tempo: tempoDariForm(tipe, form.get("tempo")),
  };
  // Constraint transactions_tempo_lunas: tanggal lunas hanya untuk transaksi tempo.
  if (!patch.tempo) patch.tempo_lunas = null;
  if (status === "ok") {
    patch.menunggu_konfirmasi = false;
  }

  const { error } = await supabase.from("transactions").update(patch).eq("id", id);
  if (error) return { ok: false, pesan: "Gagal memperbarui transaksi." };

  revalidatePath("/", "layout");
  return { ok: true, pesan: "Transaksi diperbarui." };
}

export async function hapusTransaksi(txId: string): Promise<HasilAksi> {
  const validId = z.uuid().safeParse(txId);
  if (!validId.success) return { ok: false, pesan: "Transaksi tidak valid." };
  const { supabase } = await denganPengguna();
  const { error } = await supabase.from("transactions").delete().eq("id", validId.data);
  if (error) return { ok: false, pesan: "Gagal menghapus transaksi." };
  revalidatePath("/", "layout");
  return { ok: true, pesan: "Transaksi dihapus." };
}

/** Tandai utang ke toko sudah dibayar (spec utang-toko: Lunasi utang toko). */
export async function lunasiUtang(txId: string): Promise<HasilAksi> {
  const id = z.uuid().safeParse(txId);
  if (!id.success) return { ok: false, pesan: "Transaksi tidak valid." };
  const { supabase } = await denganPengguna();
  // Kunci: hanya tempo yang belum lunas, agar klik ganda tidak menimpa tanggal pelunasan.
  const { data: diubah, error } = await supabase
    .from("transactions")
    .update({ tempo_lunas: hariIni() })
    .eq("id", id.data)
    .eq("tempo", true)
    .is("tempo_lunas", null)
    .select("id");
  if (error) return { ok: false, pesan: "Gagal menandai utang lunas." };
  if (!diubah?.length) {
    const { data: tx } = await supabase.from("transactions").select("tempo").eq("id", id.data).maybeSingle();
    return { ok: false, pesan: tx?.tempo ? "Utang ini sudah ditandai lunas." : "Transaksi ini bukan utang." };
  }
  revalidatePath("/", "layout");
  return { ok: true, pesan: "Utang ditandai sudah dibayar." };
}

/** Pakai sparepart dari stok untuk pekerjaan (spec stok-sparepart). Tidak membuat transaksi. */
export async function pakaiStok(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const parsed = z
    .object({
      job_id: z.uuid("Pekerjaan tidak valid"),
      stock_item_id: z.uuid("Pilih spare part dari stok"),
      qty: z.coerce.number({ message: "Jumlah harus angka" }).int("Jumlah harus bilangan bulat").min(1, "Jumlah minimal 1"),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, pesan: parsed.error.issues[0].message };
  const { job_id, stock_item_id, qty } = parsed.data;
  const { supabase } = await denganPengguna();

  const [{ data: job }, { data: stok }] = await Promise.all([
    supabase.from("jobs").select("status").eq("id", job_id).maybeSingle(),
    supabase.from("stock_items").select("nama_item, qty_sisa, harga_beli").eq("id", stock_item_id).maybeSingle(),
  ]);
  if (!job) return { ok: false, pesan: "Pekerjaan tidak ditemukan." };
  if (!stok) return { ok: false, pesan: "Stok tidak ditemukan. Muat ulang halaman." };
  const lama = Number(stok.qty_sisa);
  const tolak = tolakPakaiStok(job.status as StatusPekerjaan, stok.nama_item, lama, qty);
  if (tolak) return { ok: false, pesan: tolak };

  // Kunci optimistik pada qty_sisa; baris dihapus bila habis, mengikuti ubahQtyStok.
  const sisa = lama - qty;
  const { data: diubah, error: e1 } = sisa === 0
    ? await supabase.from("stock_items").delete().eq("id", stock_item_id).eq("qty_sisa", lama).select("id")
    : await supabase.from("stock_items").update({ qty_sisa: sisa, updated_at: new Date().toISOString() }).eq("id", stock_item_id).eq("qty_sisa", lama).select("id");
  if (e1) return { ok: false, pesan: "Gagal memakai stok." };
  if (!diubah?.length) return { ok: false, pesan: "Stok berubah. Muat ulang halaman." };

  const { error: e2 } = await supabase.from("stock_usages").insert({
    job_id, stock_item_id: sisa === 0 ? null : stock_item_id, nama_item: stok.nama_item, qty, harga_beli: Number(stok.harga_beli),
  });
  if (e2) {
    // Kompensasi: stok tidak boleh berkurang tanpa catatan pemakaian.
    if (sisa === 0) await supabase.from("stock_items").insert({ nama_item: stok.nama_item, qty_sisa: lama, harga_beli: stok.harga_beli });
    else await supabase.from("stock_items").update({ qty_sisa: lama }).eq("id", stock_item_id);
    return { ok: false, pesan: "Gagal mencatat pemakaian stok." };
  }
  revalidatePath("/", "layout");
  return { ok: true, pesan: `${stok.nama_item} × ${qty} dipakai untuk pekerjaan ini.` };
}

/** Batalkan pemakaian stok dan kembalikan jumlahnya (spec stok-sparepart: Kembalikan pemakaian ke stok). */
export async function kembalikanStok(usageId: string): Promise<HasilAksi> {
  const id = z.uuid().safeParse(usageId);
  if (!id.success) return { ok: false, pesan: "Pemakaian tidak valid." };
  const { supabase } = await denganPengguna();
  const { data: pakai } = await supabase
    .from("stock_usages").select("job_id, stock_item_id, nama_item, qty, harga_beli").eq("id", id.data).maybeSingle();
  if (!pakai) return { ok: false, pesan: "Pemakaian sudah dikembalikan." };
  const { data: job } = await supabase.from("jobs").select("status").eq("id", pakai.job_id).maybeSingle();
  if (!job || job.status === "dibayar" || job.status === "batal") return { ok: false, pesan: "Pekerjaan ini sudah tidak bisa diubah." };

  // Hapus pemakaian dulu agar klik ganda tidak menambah stok dua kali.
  const { data: dihapus, error: e1 } = await supabase.from("stock_usages").delete().eq("id", id.data).select("id");
  if (e1) return { ok: false, pesan: "Gagal mengembalikan stok." };
  if (!dihapus?.length) return { ok: false, pesan: "Pemakaian sudah dikembalikan." };

  // Stok asal terhapus (habis): gabung ke baris bernama dan berharga sama bila ada, agar tidak kembar.
  const { data: asal } = pakai.stock_item_id
    ? await supabase.from("stock_items").select("id, qty_sisa").eq("id", pakai.stock_item_id).maybeSingle()
    : await supabase.from("stock_items").select("id, qty_sisa").ilike("nama_item", persis(pakai.nama_item)).eq("harga_beli", pakai.harga_beli).limit(1).maybeSingle();
  const { error: e2 } = asal
    ? await supabase.from("stock_items").update({ qty_sisa: Number(asal.qty_sisa) + pakai.qty, updated_at: new Date().toISOString() }).eq("id", asal.id)
    : await supabase.from("stock_items").insert({ nama_item: pakai.nama_item, qty_sisa: pakai.qty, harga_beli: pakai.harga_beli });
  if (e2) {
    await supabase.from("stock_usages").insert({ ...pakai });
    return { ok: false, pesan: "Gagal mengembalikan stok." };
  }
  revalidatePath("/", "layout");
  return { ok: true, pesan: `${pakai.nama_item} × ${pakai.qty} dikembalikan ke stok.` };
}
