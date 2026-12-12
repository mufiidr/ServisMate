"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { persis } from "@/lib/agent/repo";
import { dataContoh } from "@/lib/contoh";
import { STATUS_BERIKUTNYA, type StatusPekerjaan } from "@/lib/domain/pekerjaan";
import { hariIni, KATEGORI_KELUAR, KATEGORI_MASUK } from "@/lib/domain/uang";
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

  const ubah: Record<string, unknown> = { status: berikut };
  if (berikut === "selesai") ubah.tanggal_selesai = hariIni();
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

const FormCatatCepat = z
  .object({
    tipe: z.enum(["keluar", "masuk"]),
    total: z.coerce.number().int().positive("Nominal harus lebih dari 0"),
    toko: teksOpsional,
    kategori: z.string(),
    tanggal: z.iso.date("Tanggal tidak valid"),
    job_id: z.union([z.uuid(), z.literal("")]).transform((s) => s || null),
  })
  .refine((d) => (d.tipe === "keluar" ? (KATEGORI_KELUAR as readonly string[]) : KATEGORI_MASUK).includes(d.kategori), "Pilih kategori yang tersedia");

export async function catatCepat(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const hasil = FormCatatCepat.safeParse(Object.fromEntries(form));
  if (!hasil.success) return { ok: false, pesan: hasil.error.issues[0].message };
  const { supabase } = await denganPengguna();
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

export async function isiDataContoh(): Promise<HasilAksi> {
  const { supabase } = await denganPengguna();
  const { count } = await supabase.from("jobs").select("id", { count: "exact", head: true });
  if (count) return { ok: false, pesan: "Data contoh hanya bisa diisi saat belum ada pekerjaan." };

  const { jobs, transaksi } = dataContoh(hariIni());
  const { data: baru, error } = await supabase
    .from("jobs")
    .insert(jobs.map(({ pelanggan, no_hp, perangkat, kerusakan, status, tarif_jasa, tanggal_masuk, tanggal_selesai }) => ({ pelanggan, no_hp, perangkat, kerusakan, status, tarif_jasa, tanggal_masuk, tanggal_selesai })))
    .select("id");
  if (error || !baru) {
    console.error("isiDataContoh:", error?.message);
    return { ok: false, pesan: "Gagal mengisi data contoh." };
  }
  const idJob = Object.fromEntries(jobs.map((j, i) => [j.kunci, baru[i].id as string]));

  for (const t of transaksi) {
    const { data: tx, error: e } = await supabase
      .from("transactions")
      .insert({ tanggal: t.tanggal, toko: t.toko, total: t.total, kategori: t.kategori, tipe: t.tipe, job_id: t.job ? idJob[t.job] : null, input_method: "manual" })
      .select("id")
      .single();
    if (e || !tx) return { ok: false, pesan: "Sebagian data contoh gagal dibuat." };
    if (t.item) await supabase.from("transaction_items").insert({ transaction_id: tx.id, nama_item: t.item, qty: 1, harga: t.total, subtotal: t.total });
  }
  revalidatePath("/", "layout");
  return { ok: true, pesan: "Data contoh terisi." };
}
