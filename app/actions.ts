"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { persis } from "@/lib/agent/repo";
import { dataContoh } from "@/lib/contoh";
import { STATUS_BERIKUTNYA, type StatusPekerjaan } from "@/lib/domain/pekerjaan";
import { hariIni, KATEGORI_KELUAR, KATEGORI_MASUK, tambahHari } from "@/lib/domain/uang";
import { denganPengguna } from "@/lib/supabase/server";

export type HasilAksi = { ok: boolean; pesan: string } | null;

const teksOpsional = z.string().trim().max(200).optional().transform((s) => s || null);

const FormPekerjaan = z.object({
  pelanggan: z.string().trim().min(1, "Nama pelanggan wajib diisi").max(100),
  no_hp: teksOpsional,
  perangkat: z.string().trim().min(1, "Perangkat wajib diisi").max(100),
  kerusakan: teksOpsional,
  tarif_jasa: z.coerce.number({ message: "Tarif harus angka" }).int("Tarif harus angka bulat").min(0, "Tarif tidak boleh negatif"),
});

export async function buatPekerjaan(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const hasil = FormPekerjaan.safeParse(Object.fromEntries(form));
  if (!hasil.success) return { ok: false, pesan: hasil.error.issues[0].message };
  const { supabase } = await denganPengguna();
  const { data, error } = await supabase.from("jobs").insert(hasil.data).select("id").single();
  if (error) return { ok: false, pesan: "Gagal menyimpan pekerjaan. Coba lagi." };
  revalidatePath("/", "layout");
  redirect(`/pekerjaan/${data.id}`);
}

export async function majukanStatus(jobId: string): Promise<HasilAksi> {
  const id = z.uuid().parse(jobId);
  const { supabase } = await denganPengguna();
  const { data: job, error } = await supabase.from("jobs").select("status, tarif_jasa, pelanggan").eq("id", id).single();
  if (error || !job) return { ok: false, pesan: "Pekerjaan tidak ditemukan." };
  const berikut = STATUS_BERIKUTNYA[job.status as StatusPekerjaan];
  if (!berikut) return { ok: false, pesan: "Pekerjaan sudah dibayar." };

  const hari = hariIni();
  const ubah: Record<string, unknown> = { status: berikut };
  if (berikut === "selesai") {
    ubah.tanggal_selesai = hari;
    ubah.garansi_hingga = tambahHari(hari, 30);
  }
  // Kunci optimistik pada status lama agar klik ganda tidak mencatat pemasukan dua kali.
  const { data: diubah, error: e2 } = await supabase.from("jobs").update(ubah).eq("id", id).eq("status", job.status).select("id");
  if (e2) return { ok: false, pesan: "Gagal mengubah status." };
  if (!diubah?.length) return { ok: false, pesan: "Status sudah berubah. Muat ulang halaman." };

  if (berikut === "dibayar" && job.tarif_jasa > 0) {
    const { error: e3 } = await supabase.from("transactions").insert({
      total: job.tarif_jasa, kategori: "Ongkos Servis", tipe: "masuk", job_id: id, input_method: "sistem", toko: job.pelanggan,
    });
    if (e3) return { ok: false, pesan: "Status berubah, tetapi pemasukan gagal dicatat. Catat lewat Catat Cepat." };
  }
  revalidatePath("/", "layout");
  return { ok: true, pesan: "Status diperbarui." };
}

const FormCatatCepat = z.object({
  tipe: z.enum(["keluar", "masuk"]),
  total: z.coerce.number().int().positive("Nominal harus lebih dari 0"),
  toko: teksOpsional,
  kategori: z.string().trim().min(1, "Pilih kategori yang tersedia").max(60),
  tanggal: z.iso.date("Tanggal tidak valid"),
  job_id: z.union([z.uuid(), z.literal("")]).transform((s) => s || null),
});

export async function catatCepat(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const hasil = FormCatatCepat.safeParse(Object.fromEntries(form));
  if (!hasil.success) return { ok: false, pesan: hasil.error.issues[0].message };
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
  const { error } = await supabase.from("transactions").insert({ ...hasil.data, input_method: "manual" });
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
  if (nilai.startsWith("job:")) {
    const jobId = nilai.slice(4);
    const { data: job } = await supabase.from("jobs").select("id, perangkat, pelanggan").eq("id", jobId).maybeSingle();
    if (!job) return { ok: false, pesan: "Pekerjaan tidak ditemukan." };
    ubah.job_id = job.id;
    label = `Servis ${job.perangkat} ${job.pelanggan}`;
  } else if (nilai === "stok") {
    ubah.job_id = null;
    label = "Stok sparepart";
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
    pesan = `Oke, lain kali ${tx.toko} otomatis masuk ${tx.kategori}.`;
  }
  revalidatePath("/", "layout");
  return { ok: true, pesan };
}

async function masukkanContohKeDb() {
  const { supabase } = await denganPengguna();
  const { jobs, transaksi, stok, aturan } = dataContoh(hariIni());
  const { data: baru, error } = await supabase
    .from("jobs")
    .insert(
      jobs.map(({ pelanggan, no_hp, perangkat, kerusakan, status, tarif_jasa, tanggal_masuk, tanggal_selesai, garansi_hingga }) => ({
        pelanggan,
        no_hp,
        perangkat,
        kerusakan,
        status,
        tarif_jasa,
        tanggal_masuk,
        tanggal_selesai,
        garansi_hingga,
      })),
    )
    .select("id");
  if (error || !baru) {
    console.error("isiDataContoh:", error?.message);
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
      })
      .select("id")
      .single();
    if (e || !tx) return { ok: false, pesan: "Sebagian data contoh gagal dibuat." };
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

  for (const s of stok) {
    await supabase.from("stock_items").insert({ nama_item: s.nama_item, qty_sisa: s.qty_sisa, harga_beli: s.harga_beli });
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
  await supabase.from("agent_questions").delete().eq("user_id", userId);
  await supabase.from("warranty_claims").delete().eq("user_id", userId);
  await supabase.from("transactions").delete().eq("user_id", userId);
  await supabase.from("jobs").delete().eq("user_id", userId);
  await supabase.from("stock_items").delete().eq("user_id", userId);
  await supabase.from("category_rules").delete().eq("user_id", userId);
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
    return { ok: true, pesan: `Aturan ${parsed.data.toko} diperbarui.` };
  }
  const { error } = await supabase.from("category_rules").insert({
    toko: parsed.data.toko,
    kategori: parsed.data.kategori,
    sumber: "manual",
  });
  if (error) return { ok: false, pesan: "Gagal menambah aturan." };
  revalidatePath("/", "layout");
  return { ok: true, pesan: `Lain kali ${parsed.data.toko} otomatis masuk ${parsed.data.kategori}.` };
}

export async function hapusAturanKategori(id: string): Promise<HasilAksi> {
  const validId = z.uuid().parse(id);
  const { supabase } = await denganPengguna();
  const { error } = await supabase.from("category_rules").delete().eq("id", validId);
  if (error) return { ok: false, pesan: "Gagal menghapus aturan." };
  revalidatePath("/", "layout");
  return { ok: true, pesan: "Aturan dihapus." };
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
  nama_item: z.string().trim().min(2, "Nama sparepart wajib diisi").max(80),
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
  return { ok: true, pesan: "Stok sparepart ditambahkan." };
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
