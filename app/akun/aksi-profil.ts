"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { emailDariUsername, SkemaAkun } from "@/lib/domain/akun";
import { emailInternal, SkemaBiodata, SkemaEmail, SkemaPasswordBaru } from "@/lib/domain/profil";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseAktif } from "@/lib/supabase/konfig";
import { supabaseServer } from "@/lib/supabase/server";

export type HasilProfil = { pesan: string; ok?: boolean } | null;

const GAGAL: HasilProfil = { pesan: "Gagal menyimpan. Coba lagi." };
const teks = (fd: FormData, k: string) => String(fd.get(k) ?? "");

/** Sesi pengguna yang sudah punya akun; uid dan email selalu dari klaim sesi, bukan dari form. */
async function sesiAkun() {
  if (!supabaseAktif()) return null;
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  const email = data?.claims?.email;
  if (!uid || typeof email !== "string" || !email) return null;
  return { supabase, uid, email };
}

async function jalankan(kerja: () => Promise<HasilProfil>): Promise<HasilProfil> {
  try {
    return await kerja();
  } catch {
    return GAGAL;
  }
}

export async function simpanBiodata(_prev: HasilProfil, fd: FormData): Promise<HasilProfil> {
  const form = SkemaBiodata.safeParse({
    nama_lengkap: teks(fd, "nama_lengkap"),
    nama_usaha: teks(fd, "nama_usaha"),
    no_hp: teks(fd, "no_hp"),
    alamat: teks(fd, "alamat"),
  });
  if (!form.success) return { pesan: form.error.issues[0].message };
  return jalankan(async () => {
    const sesi = await sesiAkun();
    if (!sesi) return GAGAL;
    const { error } = await sesi.supabase
      .from("profiles")
      .update({ ...form.data, updated_at: new Date().toISOString() })
      .eq("user_id", sesi.uid);
    if (error) return GAGAL;
    revalidatePath("/akun");
    return { pesan: "Biodata tersimpan.", ok: true };
  });
}

/** Menambah atau mengganti email asli lewat link konfirmasi Supabase (design profil-pengguna §3). */
export async function kirimEmail(_prev: HasilProfil, fd: FormData): Promise<HasilProfil> {
  const form = SkemaEmail.safeParse(teks(fd, "email"));
  if (!form.success) return { pesan: form.error.issues[0].message };
  const email = form.data;
  return jalankan(async () => {
    const sesi = await sesiAkun();
    if (!sesi) return GAGAL;
    if (sesi.email === email) return { pesan: "Email ini sudah terpasang di akunmu." };
    const h = await headers();
    const asal = h.get("origin") ?? `https://${h.get("host")}`;
    const { data, error } = await sesi.supabase.auth.updateUser({ email }, { emailRedirectTo: `${asal}/auth/konfirmasi` });
    if (error) {
      if (error.code === "email_exists") return { pesan: "Email sudah dipakai akun lain." };
      if (error.code === "over_email_send_rate_limit") return { pesan: "Terlalu banyak permintaan email. Coba lagi nanti." };
      return GAGAL;
    }
    // Bila Confirm email mati, Supabase memasang email tanpa verifikasi: kembalikan, karena spec melarang email belum terverifikasi dipakai login.
    if (data.user?.email === email) {
      await supabaseAdmin().auth.admin.updateUserById(sesi.uid, { email: sesi.email, email_confirm: true });
      return { pesan: "Verifikasi email belum aktif. Hubungi admin." };
    }
    revalidatePath("/akun");
    return { pesan: `Cek email ${email} untuk konfirmasi.`, ok: true };
  });
}

/** Username baru di profil; email login ikut diganti bila masih internal (design §5). */
export async function gantiUsername(_prev: HasilProfil, fd: FormData): Promise<HasilProfil> {
  const form = SkemaAkun.shape.username.safeParse(teks(fd, "username"));
  if (!form.success) return { pesan: form.error.issues[0].message };
  const baru = form.data;
  return jalankan(async () => {
    const sesi = await sesiAkun();
    if (!sesi) return GAGAL;
    const admin = supabaseAdmin();
    const { data: lama } = await admin.from("profiles").select("username").eq("user_id", sesi.uid).maybeSingle();
    if (lama?.username === baru) return { pesan: "Username ini sudah kamu pakai." };
    const simpan = await admin.from("profiles").upsert({ user_id: sesi.uid, username: baru });
    if (simpan.error) return simpan.error.code === "23505" ? { pesan: "Username sudah dipakai." } : GAGAL;
    if (emailInternal(sesi.email)) {
      const akun = await admin.auth.admin.updateUserById(sesi.uid, { email: emailDariUsername(baru), email_confirm: true });
      if (akun.error) {
        if (lama) await admin.from("profiles").update({ username: lama.username }).eq("user_id", sesi.uid);
        return akun.error.code === "email_exists" ? { pesan: "Username sudah dipakai." } : GAGAL;
      }
      await sesi.supabase.auth.refreshSession();
    }
    revalidatePath("/", "layout");
    return { pesan: "Username diganti.", ok: true };
  });
}

export async function gantiPassword(_prev: HasilProfil, fd: FormData): Promise<HasilProfil> {
  const lama = teks(fd, "password_lama");
  const form = SkemaPasswordBaru.safeParse(teks(fd, "password_baru"));
  if (!lama) return { pesan: "Password lama salah." };
  if (!form.success) return { pesan: form.error.issues[0].message };
  return jalankan(async () => {
    const sesi = await sesiAkun();
    if (!sesi) return GAGAL;
    // Verifikasi password lama; sesi tetap milik pengguna yang sama.
    const cek = await sesi.supabase.auth.signInWithPassword({ email: sesi.email, password: lama });
    if (cek.error) return cek.error.code === "invalid_credentials" ? { pesan: "Password lama salah." } : GAGAL;
    const { error } = await sesi.supabase.auth.updateUser({ password: form.data });
    if (error) return GAGAL;
    return { pesan: "Password diganti.", ok: true };
  });
}

const TIPE_FOTO = ["image/jpeg", "image/png", "image/webp"];

/** Foto sudah dikompres di browser (≤ 512 px); server tetap memeriksa tipe dan ukuran (design §7). */
export async function simpanFoto(fd: FormData): Promise<HasilProfil> {
  const foto = fd.get("foto");
  if (!(foto instanceof Blob) || !TIPE_FOTO.includes(foto.type) || foto.size > 1024 * 1024) {
    return { pesan: "Foto harus JPG, PNG, atau WebP dan maksimal 1 MB." };
  }
  return jalankan(async () => {
    const sesi = await sesiAkun();
    if (!sesi) return GAGAL;
    const path = `${sesi.uid}/avatar`;
    const unggah = await sesi.supabase.storage.from("avatar").upload(path, foto, { upsert: true, contentType: foto.type });
    if (unggah.error) return GAGAL;
    const { error } = await sesi.supabase.from("profiles").update({ foto_path: path }).eq("user_id", sesi.uid);
    if (error) return GAGAL;
    revalidatePath("/akun");
    return { pesan: "Foto diganti.", ok: true };
  });
}

export async function hapusFoto(): Promise<HasilProfil> {
  return jalankan(async () => {
    const sesi = await sesiAkun();
    if (!sesi) return GAGAL;
    const hapus = await sesi.supabase.storage.from("avatar").remove([`${sesi.uid}/avatar`]);
    if (hapus.error) return GAGAL;
    const { error } = await sesi.supabase.from("profiles").update({ foto_path: null }).eq("user_id", sesi.uid);
    if (error) return GAGAL;
    revalidatePath("/akun");
    return { pesan: "Foto dihapus.", ok: true };
  });
}
