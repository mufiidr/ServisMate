"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { emailDariUsername, SkemaAkun } from "@/lib/domain/akun";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseAktif } from "@/lib/supabase/konfig";
import { supabaseServer } from "@/lib/supabase/server";

/** username dikembalikan agar isian tidak kosong lagi setelah React mereset form; password tidak pernah. */
export type HasilAkun = { pesan: string; username?: string } | null;

const GAGAL = { pesan: "Gagal memproses akun. Coba lagi." };
const SALAH = { pesan: "Username/email atau password salah." };

const denganUsername = (formData: FormData, hasil: HasilAkun): HasilAkun =>
  hasil && { ...hasil, username: String(formData.get("username") ?? "").slice(0, 254) };

/** Membuat akun dari sesi anonim lewat API admin, tanpa email; user_id tetap sama (design profil-pengguna §1). */
export async function daftarAkun(_prev: HasilAkun, formData: FormData): Promise<HasilAkun> {
  return denganUsername(formData, await daftar(formData));
}

async function daftar(formData: FormData): Promise<HasilAkun> {
  const form = SkemaAkun.safeParse({ username: formData.get("username") ?? "", password: formData.get("password") ?? "" });
  if (!form.success) return { pesan: form.error.issues[0].message };
  if (!supabaseAktif()) return GAGAL;
  const { username, password } = form.data;
  try {
    const supabase = await supabaseServer();
    // uid selalu dari sesi milik pengguna sendiri, tidak pernah dari input form.
    const { data } = await supabase.auth.getClaims();
    const uid = data?.claims?.sub;
    if (!uid || data.claims.email) return GAGAL;
    const admin = supabaseAdmin();
    // Profil dulu: kolom username unik sekaligus menjadi kunci anti-duplikat.
    const profil = await admin.from("profiles").insert({ user_id: uid, username });
    if (profil.error) return profil.error.code === "23505" ? { pesan: "Username sudah dipakai." } : GAGAL;
    const akun = await admin.auth.admin.updateUserById(uid, {
      email: emailDariUsername(username),
      password,
      email_confirm: true,
    });
    if (akun.error) {
      await admin.from("profiles").delete().eq("user_id", uid);
      return akun.error.code === "email_exists" ? { pesan: "Username sudah dipakai." } : GAGAL;
    }
    // Token lama belum membawa klaim email; segarkan supaya halaman langsung membaca akun baru.
    await supabase.auth.refreshSession();
  } catch {
    return GAGAL;
  }
  revalidatePath("/", "layout");
  return null;
}

/** Email login untuk sebuah username: email asli bila sudah diverifikasi, selain itu email internal (design §4). */
async function emailLogin(username: string): Promise<string> {
  const admin = supabaseAdmin();
  const { data } = await admin.from("profiles").select("user_id").eq("username", username).maybeSingle();
  if (!data) return emailDariUsername(username);
  const { data: user } = await admin.auth.admin.getUserById(data.user_id as string);
  return user.user?.email || emailDariUsername(username);
}

/** Masuk dengan username atau email terverifikasi; sesi anonim di perangkat ini ditinggalkan. */
export async function masukAkun(_prev: HasilAkun, formData: FormData): Promise<HasilAkun> {
  return denganUsername(formData, await masuk(formData));
}

async function masuk(formData: FormData): Promise<HasilAkun> {
  const isian = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  // Semua kredensial tak cocok diberi pesan yang sama, supaya akun yang ada tidak bisa ditebak.
  if (!isian || isian.length > 254 || !password || password.length > 72) return SALAH;
  if (!supabaseAktif()) return GAGAL;
  try {
    let email = isian;
    if (!isian.includes("@")) {
      const username = SkemaAkun.shape.username.safeParse(isian);
      if (!username.success) return SALAH;
      email = await emailLogin(username.data);
    }
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return error.code === "invalid_credentials" ? SALAH : GAGAL;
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
