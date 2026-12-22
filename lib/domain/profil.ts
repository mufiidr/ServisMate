import { z } from "zod";
import { DOMAIN_AKUN } from "./akun";

/** String opsional: di-trim, kosong menjadi null (spec profil-pengguna: Biodata opsional). */
const opsional = (label: string, maks: number) =>
  z
    .string()
    .trim()
    .max(maks, `${label} maksimal ${maks} karakter.`)
    .transform((s) => s || null);

export const SkemaBiodata = z.object({
  nama_lengkap: opsional("Nama lengkap", 80),
  nama_usaha: opsional("Nama usaha", 80),
  no_hp: z
    .string()
    .transform((s) => s.replace(/[\s\-+]/g, ""))
    .refine((s) => s === "" || /^\d{8,15}$/.test(s), "No. HP harus 8–15 digit.")
    .transform((s) => s || null),
  alamat: opsional("Alamat usaha", 200),
});
export type Biodata = z.output<typeof SkemaBiodata>;

export const SkemaEmail = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Email tidak valid.").max(254, "Email tidak valid."))
  .refine((e) => !e.endsWith(`@${DOMAIN_AKUN}`), "Email tidak valid.");

export const SkemaPasswordBaru = z
  .string()
  .min(8, "Password minimal 8 karakter.")
  .max(72, "Password maksimal 72 karakter.");

/** Email login yang dibuat aplikasi dari username, bukan email asli pengguna. */
export const emailInternal = (email: string) => email.endsWith(`@${DOMAIN_AKUN}`);
