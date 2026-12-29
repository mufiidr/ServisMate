"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { emailDariUsername, SkemaAkun } from "@/lib/domain/akun";
import { emailInternal, type Biodata, SkemaBiodata, SkemaEmail, SkemaPasswordBaru } from "@/lib/domain/profil";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseAktif } from "@/lib/supabase/konfig";
import { supabaseServer } from "@/lib/supabase/server";

export type HasilProfil = { pesan: string; ok?: boolean } | null;

const GAGAL = { pesan: "Gagal menyimpan. Coba lagi." };
const TIPE_FOTO = ["image/jpeg", "image/png", "image/webp"];
const teks = (fd: FormData, k: string) => String(fd.get(k) ?? "");

type Sesi = { supabase: Awaited<ReturnType<typeof supabaseServer>>; uid: string; email: string };

/** Sesi pengguna yang sudah punya akun; uid dan email selalu dari klaim sesi, bukan dari form. */
async function sesiAkun(): Promise<Sesi | null> {
  if (!supabaseAktif()) return null;
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  const email = data?.claims?.email;
  if (!uid || typeof email !== "string" || !email) return null;
  return { supabase, uid, email };
}

/** Semua isian satu form divalidasi dulu supaya satu isian salah tidak menyimpan sebagian (spec: Dua tombol simpan di profil). */
type FormProfil = { biodata: Biodata; email: string | null; foto: Blob | null; hapusFoto: boolean };
type FormKeamanan = { username: string; password: { baru: string; lama: string } | null };

function bacaProfil(fd: FormData): { galat: string } | FormProfil {
  const biodata = SkemaBiodata.safeParse({
    nama_lengkap: teks(fd, "nama_lengkap"),
    nama_usaha: teks(fd, "nama_usaha"),
    no_hp: teks(fd, "no_hp"),
    alamat: teks(fd, "alamat"),
  });
  if (!biodata.success) return { galat: biodata.error.issues[0].message };
  let email: string | null = null;
  if (teks(fd, "email").trim()) {
    const e = SkemaEmail.safeParse(teks(fd, "email"));
    if (!e.success) return { galat: e.error.issues[0].message };
    email = e.data;
  }
  const isiFoto = fd.get("foto");
  const foto = isiFoto instanceof Blob && isiFoto.size > 0 ? isiFoto : null;
  if (foto && (!TIPE_FOTO.includes(foto.type) || foto.size > 1024 * 1024)) {
    return { galat: "Foto harus JPG, PNG, atau WebP dan maksimal 1 MB." };
  }
  return { biodata: biodata.data, email, foto, hapusFoto: teks(fd, "hapus_foto") === "1" };
}

function bacaKeamanan(fd: FormData): { galat: string } | FormKeamanan {
  const username = SkemaAkun.shape.username.safeParse(teks(fd, "username"));
  if (!username.success) return { galat: username.error.issues[0].message };
  let password: FormKeamanan["password"] = null;
  if (teks(fd, "password_baru")) {
    const p = SkemaPasswordBaru.safeParse(teks(fd, "password_baru"));
    if (!p.success) return { galat: p.error.issues[0].message };
    if (!teks(fd, "password_lama")) return { galat: "Password sekarang salah." };
    password = { baru: p.data, lama: teks(fd, "password_lama") };
  }
  if (teks(fd, "password_konfirmasi") !== teks(fd, "password_baru")) return { galat: "Konfirmasi password tidak sama dengan password baru." };
  return { username: username.data, password };
}

/** Username baru di profil; email login ikut diganti bila masih internal (design §5). */
async function simpanUsername(sesi: Sesi, baru: string): Promise<HasilProfil> {
  const admin = supabaseAdmin();
  const { data: lama } = await admin.from("profiles").select("username").eq("user_id", sesi.uid).maybeSingle();
  if (lama?.username === baru) return null;
  const simpan = await admin.from("profiles").upsert({ user_id: sesi.uid, username: baru });
  if (simpan.error) return simpan.error.code === "23505" ? { pesan: "Username sudah dipakai." } : GAGAL;
  if (!emailInternal(sesi.email)) return null;
  const akun = await admin.auth.admin.updateUserById(sesi.uid, { email: emailDariUsername(baru), email_confirm: true });
  if (akun.error) {
    if (lama) await admin.from("profiles").update({ username: lama.username }).eq("user_id", sesi.uid);
    return akun.error.code === "email_exists" ? { pesan: "Username sudah dipakai." } : GAGAL;
  }
  await sesi.supabase.auth.refreshSession();
  return null;
}

async function simpanFoto(sesi: Sesi, foto: Blob | null, hapus: boolean): Promise<HasilProfil> {
  const path = `${sesi.uid}/avatar`;
  const bucket = sesi.supabase.storage.from("avatar");
  if (foto) {
    if ((await bucket.upload(path, foto, { upsert: true, contentType: foto.type })).error) return GAGAL;
  } else if (hapus) {
    if ((await bucket.remove([path])).error) return GAGAL;
  } else return null;
  const { error } = await sesi.supabase.from("profiles").update({ foto_path: foto ? path : null }).eq("user_id", sesi.uid);
  return error ? GAGAL : null;
}

/** Mengirim link konfirmasi ke email baru lewat alur email_change Supabase (design §3). */
async function simpanEmail(sesi: Sesi, email: string): Promise<HasilProfil> {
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
  return null;
}

/** Form profil: biodata, foto, lalu email paling akhir karena mengirim surat (design §9). */
export async function simpanProfil(_prev: HasilProfil, fd: FormData): Promise<HasilProfil> {
  const form = bacaProfil(fd);
  if ("galat" in form) return { pesan: form.galat };
  try {
    const sesi = await sesiAkun();
    if (!sesi) return GAGAL;
    const biodata = await sesi.supabase
      .from("profiles")
      .update({ ...form.biodata, updated_at: new Date().toISOString() })
      .eq("user_id", sesi.uid);
    if (biodata.error) return GAGAL;
    const gagalFoto = await simpanFoto(sesi, form.foto, form.hapusFoto);
    if (gagalFoto) return selesai(gagalFoto);
    const emailBaru = form.email && form.email !== sesi.email ? form.email : null;
    if (emailBaru) {
      const gagal = await simpanEmail(sesi, emailBaru);
      if (gagal) return selesai(gagal);
      return selesai({ pesan: "Profil tersimpan. Cek emailmu untuk konfirmasi.", ok: true });
    }
    return selesai({ pesan: "Profil tersimpan.", ok: true });
  } catch {
    return GAGAL;
  }
}

/** Form keamanan: verifikasi password lama dulu, lalu username dan password (design §9). */
export async function ubahKeamanan(_prev: HasilProfil, fd: FormData): Promise<HasilProfil> {
  const form = bacaKeamanan(fd);
  if ("galat" in form) return { pesan: form.galat };
  try {
    const sesi = await sesiAkun();
    if (!sesi) return GAGAL;
    if (form.password) {
      // Verifikasi password lama sebelum menulis apa pun; sesi tetap milik pengguna yang sama.
      const cek = await sesi.supabase.auth.signInWithPassword({ email: sesi.email, password: form.password.lama });
      if (cek.error) return cek.error.code === "invalid_credentials" ? { pesan: "Password sekarang salah." } : GAGAL;
    }
    const gagalUsername = await simpanUsername(sesi, form.username);
    if (gagalUsername) return selesai(gagalUsername);
    if (form.password && (await sesi.supabase.auth.updateUser({ password: form.password.baru })).error) return selesai(GAGAL);
    return selesai({ pesan: "Username dan password tersimpan.", ok: true });
  } catch {
    return GAGAL;
  }
}

/** Langkah yang sudah tersimpan tetap tampil walau langkah berikutnya gagal. */
function selesai(hasil: HasilProfil): HasilProfil {
  revalidatePath("/", "layout");
  return hasil;
}
