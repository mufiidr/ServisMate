import { z } from "zod";

/** Penanda dari antrean HP (spec catat-offline): id menjadi primary key, dibuat menentukan tanggalnya. */
export const DariHp = z.object({
  id: z.uuid().optional(),
  dibuat: z.iso.datetime().optional(),
  pemilik: z.string().max(100).optional(),
});

/** Jam HP yang terlalu maju tidak dipercaya. */
export function waktuTulis(dibuat?: string): Date {
  const sekarang = new Date();
  return dibuat && new Date(dibuat) < sekarang ? new Date(dibuat) : sekarang;
}

export const AKUN_LAIN = () =>
  Response.json({ ok: false, kode: "AKUN_LAIN", pesan: "Akun di HP ini sudah berganti. Muat ulang halaman." }, { status: 409 });
