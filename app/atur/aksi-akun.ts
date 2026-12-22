"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { emailDariUsername, SkemaAkun } from "@/lib/domain/akun";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { COOKIE_SESI_LOKAL, modeLokal, OPSI_COOKIE, opsiCookieLokal, sesiHilang, supabaseAktif } from "@/lib/supabase/konfig";
import { supabaseServer } from "@/lib/supabase/server";

/** username dikembalikan agar isian tidak kosong lagi setelah React mereset form; password tidak pernah. `masuk`: akun sudah jadi, tinggal masuk. */
export type HasilAkun = { pesan: string; username?: string; masuk?: boolean } | null;

const GAGAL = { pesan: "Gagal memproses akun. Coba lagi." };
const DIPAKAI = { pesan: "Username sudah dipakai." };
const GAGAL_MULAI = { pesan: "Gagal memulai. Coba lagi." };
const SALAH = { pesan: "Username/email atau password salah." };

const denganUsername = (formData: FormData, hasil: HasilAkun): HasilAkun =>
  hasil && { ...hasil, username: String(formData.get("username") ?? "").slice(0, 254) };

/** Satu-satunya tempat akun tamu dibuat (spec sesi-dan-navigasi: Sesi tamu atas pilihan pengguna). */
export async function masukTamu(): Promise<HasilAkun> {
  if (modeLokal()) {
    const store = await cookies();
    const https = (await headers()).get("x-forwarded-proto") === "https";
    if (!store.get(COOKIE_SESI_LOKAL)?.value) store.set(COOKIE_SESI_LOKAL, crypto.randomUUID(), opsiCookieLokal(https));
  } else {
    // Tidak menandai Supabase offline: satu kegagalan tidak boleh memindahkan pengguna lain ke cadangan lokal.
    if (!supabaseAktif()) return GAGAL_MULAI;
    try {
      const supabase = await supabaseServer();
      const { data, error } = await supabase.auth.getClaims();
      // Gangguan bukan berarti tanpa sesi: akun tamu baru akan menimpa sesi lama beserta catatannya.
      if (!data?.claims?.sub && !sesiHilang(error)) return GAGAL_MULAI;
      if (!data?.claims?.sub && (await supabase.auth.signInAnonymously()).error) return GAGAL_MULAI;
    } catch {
      return GAGAL_MULAI;
    }
  }
  revalidatePath("/", "layout");
  redirect("/");
}

/** Masuk dan daftar dari layar masuk: sama dengan di /akun, lalu ke Beranda. */
export async function masukDariLayar(prev: HasilAkun, formData: FormData): Promise<HasilAkun> {
  const hasil = await masukAkun(prev, formData);
  if (hasil) return hasil;
  redirect("/");
}

export async function daftarDariLayar(_: HasilAkun, formData: FormData): Promise<HasilAkun> {
  const hasil = denganUsername(formData, await daftar(formData, true));
  if (hasil) return hasil;
  redirect("/");
}

/** Membuat akun dari sesi anonim lewat API admin, tanpa email; user_id tetap sama (design profil-pengguna §1). */
export async function daftarAkun(_prev: HasilAkun, formData: FormData): Promise<HasilAkun> {
  return denganUsername(formData, await daftar(formData, false));
}

/** `bolehBaru`: hanya layar masuk yang boleh membuat akun tanpa sesi; di /akun itu berarti catatan tamu tertinggal. */
async function daftar(formData: FormData, bolehBaru: boolean): Promise<HasilAkun> {
  const form = SkemaAkun.safeParse({ username: formData.get("username") ?? "", password: formData.get("password") ?? "" });
  if (!form.success) return { pesan: form.error.issues[0].message };
  if (!supabaseAktif()) return GAGAL;
  const { username, password } = form.data;
  try {
    const supabase = await supabaseServer();
    // uid selalu dari sesi milik pengguna sendiri, tidak pernah dari input form.
    const { data, error } = await supabase.auth.getClaims();
    const uid = data?.claims?.sub;
    if (!uid) {
      if (!sesiHilang(error)) return GAGAL;
      if (!bolehBaru) return { pesan: "Sesi habis. Muat ulang halaman." };
      const hasil = await daftarTanpaTamu(username, password);
      if (!hasil) revalidatePath("/", "layout");
      return hasil;
    }
    if (data.claims.email) return GAGAL;
    const admin = supabaseAdmin();
    // Profil dulu: kolom username unik sekaligus menjadi kunci anti-duplikat.
    const profil = await admin.from("profiles").insert({ user_id: uid, username });
    if (profil.error) return profil.error.code === "23505" ? DIPAKAI : GAGAL;
    const akun = await admin.auth.admin.updateUserById(uid, {
      email: emailDariUsername(username),
      password,
      email_confirm: true,
    });
    if (akun.error) {
      await admin.from("profiles").delete().eq("user_id", uid);
      return akun.error.code === "email_exists" ? DIPAKAI : GAGAL;
    }
    // Token lama belum membawa klaim email; segarkan supaya halaman langsung membaca akun baru.
    await supabase.auth.refreshSession();
  } catch {
    return GAGAL;
  }
  revalidatePath("/", "layout");
  return null;
}

/** Perangkat tanpa sesi: akun langsung dibuat, sehingga pendaftaran gagal tidak meninggalkan akun tamu. */
async function daftarTanpaTamu(username: string, password: string): Promise<HasilAkun> {
  const admin = supabaseAdmin();
  const email = emailDariUsername(username);
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) return error?.code === "email_exists" ? DIPAKAI : GAGAL;
  const profil = await admin.from("profiles").insert({ user_id: data.user.id, username });
  if (profil.error) {
    // Hanya pengguna yang baru dibuat di permintaan ini.
    const hapus = () => admin.auth.admin.deleteUser(data.user.id);
    if ((await hapus()).error) await hapus();
    return profil.error.code === "23505" ? DIPAKAI : GAGAL;
  }
  const supabase = await supabaseServer();
  const masuk = await supabase.auth.signInWithPassword({ email, password });
  return masuk.error ? { pesan: "Akun sudah dibuat. Silakan masuk.", masuk: true } : null;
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

/** Keluar dari akun, lalu kembali ke layar masuk tanpa membuat akun tamu. */
export async function keluarAkun() {
  if (supabaseAktif()) {
    const supabase = await supabaseServer();
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  }
  // signOut tidak menghapus cookie bila server gagal dihubungi; pengguna tetap harus benar-benar keluar.
  const store = await cookies();
  store.getAll().filter((c) => c.name.startsWith(OPSI_COOKIE.name)).forEach((c) => store.delete(c.name));
  revalidatePath("/", "layout");
  redirect("/masuk");
}
