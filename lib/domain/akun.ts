import { z } from "zod";

/** Supabase Auth wajib email; username dipetakan ke domain milik proyek tanpa MX, jadi tidak pernah ada surat (design §2). `.local` ditolak Supabase. */
export const DOMAIN_AKUN = "servismate.vercel.app";

export const SkemaAkun = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._]{3,20}$/, "Username 3–20 karakter: huruf kecil, angka, titik, atau garis bawah."),
  // 72 = batas panjang bcrypt di Supabase Auth.
  password: z.string().min(8, "Password minimal 8 karakter.").max(72, "Password maksimal 72 karakter."),
});

export const emailDariUsername = (username: string) => `${username}@${DOMAIN_AKUN}`;

const AKHIRAN = `@${DOMAIN_AKUN}`;
export const usernameDariEmail = (email: string) => (email.endsWith(AKHIRAN) ? email.slice(0, -AKHIRAN.length) : email);
