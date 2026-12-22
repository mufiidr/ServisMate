"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { emailDariUsername, SkemaAkun } from "@/lib/domain/akun";
import { supabaseAktif } from "@/lib/supabase/konfig";
import { supabaseServer } from "@/lib/supabase/server";

/** username dikembalikan agar isian tidak kosong lagi setelah React mereset form; password tidak pernah. */
export type HasilAkun = { pesan: string; username?: string } | null;

const GAGAL = { pesan: "Gagal memproses akun. Coba lagi." };

function bacaForm(formData: FormData) {
  return SkemaAkun.safeParse({ username: formData.get("username") ?? "", password: formData.get("password") ?? "" });
}

const denganUsername = (formData: FormData, hasil: HasilAkun): HasilAkun =>
  hasil && { ...hasil, username: String(formData.get("username") ?? "").slice(0, 20) };

/** Mengubah sesi anonim menjadi akun username + password; user_id tetap sama (spec akun-pengguna). */
export async function daftarAkun(_prev: HasilAkun, formData: FormData): Promise<HasilAkun> {
  return denganUsername(formData, await daftar(formData));
}

async function daftar(formData: FormData): Promise<HasilAkun> {
  const form = bacaForm(formData);
  if (!form.success) return { pesan: form.error.issues[0].message };
  if (!supabaseAktif()) return GAGAL;
  const supabase = await supabaseServer();
  try {
    const email = await supabase.auth.updateUser({ email: emailDariUsername(form.data.username) });
    if (email.error) {
      return email.error.code === "email_exists" || email.error.code === "user_already_exists"
        ? { pesan: "Username sudah dipakai." }
        : GAGAL;
    }
    // Email sudah tersimpan; password diulang sekali bila gagal (design §3).
    let sandi = await supabase.auth.updateUser({ password: form.data.password });
    if (sandi.error) sandi = await supabase.auth.updateUser({ password: form.data.password });
    if (sandi.error) return GAGAL;
    // Token lama belum membawa klaim email; segarkan supaya statusAkun langsung membaca akun baru.
    await supabase.auth.refreshSession();
  } catch {
    return GAGAL;
  }
  revalidatePath("/", "layout");
  return null;
}

/** Masuk ke akun yang sudah ada; sesi anonim di perangkat ini ditinggalkan. */
export async function masukAkun(_prev: HasilAkun, formData: FormData): Promise<HasilAkun> {
  return denganUsername(formData, await masuk(formData));
}

async function masuk(formData: FormData): Promise<HasilAkun> {
  const form = bacaForm(formData);
  // Jangan bocorkan aturan format saat masuk: semua kredensial tak cocok diberi pesan yang sama.
  if (!form.success) return { pesan: "Username atau password salah." };
  if (!supabaseAktif()) return GAGAL;
  const supabase = await supabaseServer();
  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: emailDariUsername(form.data.username),
      password: form.data.password,
    });
    if (error) return error.code === "invalid_credentials" ? { pesan: "Username atau password salah." } : GAGAL;
  } catch {
    return GAGAL;
  }
  revalidatePath("/", "layout");
  return null;
}

/** Keluar dari akun; proxy membuat sesi anonim baru saat halaman dibuka lagi. */
export async function keluarAkun() {
  if (supabaseAktif()) {
    const supabase = await supabaseServer();
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  }
  revalidatePath("/", "layout");
  redirect("/akun");
}
