import { z } from "zod";
import { FormPekerjaan, teksOpsional } from "./form-pekerjaan";
import { tolakJanji } from "./pekerjaan";
import { KATEGORI_KELUAR, KATEGORI_MASUK, METODE_BAYAR, tolakKaitanPribadi } from "./uang";
import { tempoDariForm } from "./utang";

export const Metode = z.enum(METODE_BAYAR, "Pilih metode bayar").default("tunai");

const jobId = z.uuid("Pilih pekerjaannya dulu");

export const kategoriBawaan = (tipe: "keluar" | "masuk"): readonly string[] => (tipe === "keluar" ? KATEGORI_KELUAR : KATEGORI_MASUK);

/** Isian semua aksi yang menambah data; dipakai di HP sebelum disimpan dan lagi di server (spec catat-offline). */
export const FORM_TAMBAH = {
  pekerjaan: FormPekerjaan,
  pembayaran: z.object({
    job_id: jobId,
    total: z.coerce.number("Nominal harus angka").int("Nominal harus angka bulat").positive("Nominal harus lebih dari 0"),
    metode: Metode,
    // Kosong = tanggal saat ditulis.
    tanggal: z.union([z.iso.date("Tanggal tidak valid"), z.literal("")]).optional().transform((s) => s || null),
  }),
  manual: z
    .object({
      tipe: z.enum(["keluar", "masuk"]),
      total: z.coerce.number("Nominal harus angka").int("Nominal harus angka bulat").positive("Nominal harus lebih dari 0"),
      toko: teksOpsional,
      kategori: z.string().trim().min(1, "Pilih kategori yang tersedia").max(60),
      tanggal: z.iso.date("Tanggal tidak valid"),
      job_id: z.union([z.uuid(), z.literal("")]).transform((s) => s || null),
      metode: Metode,
      tempo: z.string().optional(),
    })
    .superRefine((d, ctx) => {
      const tolak = tolakKaitanPribadi(d.kategori, d.job_id);
      if (tolak) ctx.addIssue({ code: "custom", message: tolak });
    })
    .transform((d) => ({ ...d, tempo: tempoDariForm(d.tipe, d.tempo ?? null) })),
  garansi: z.object({
    job_id: jobId,
    keluhan: z.string().trim().min(2, "Keluhan garansi wajib diisi").max(200),
    biaya_tambahan: z.coerce.number("Biaya harus angka").int("Biaya harus angka bulat").min(0, "Biaya tidak boleh negatif"),
  }),
  pakai_stok: z.object({
    job_id: jobId,
    stock_item_id: z.uuid("Pilih spare part dari stok"),
    qty: z.coerce.number({ message: "Jumlah harus angka" }).int("Jumlah harus bilangan bulat").min(1, "Jumlah minimal 1"),
  }),
  stok: z.object({
    nama_item: z.string().trim().min(2, "Nama spare part wajib diisi").max(80),
    qty_sisa: z.coerce.number("Jumlah harus angka").int("Jumlah harus bilangan bulat").min(1, "Jumlah minimal 1"),
    harga_beli: z.coerce.number("Harga harus angka").int("Harga harus angka bulat").min(0, "Harga beli tidak boleh negatif"),
  }),
  toko: z.object({
    toko: z.string().trim().min(2, "Nama toko wajib diisi").max(80),
    kategori: z.string().trim().min(1, "Kategori wajib dipilih").max(60),
  }),
  kategori: z
    .object({
      name: z.string().trim().min(2, "Nama kategori wajib diisi").max(40),
      tipe: z.enum(["keluar", "masuk"]),
    })
    .refine((d) => !kategoriBawaan(d.tipe).some((k) => k.toLowerCase() === d.name.toLowerCase()), "Kategori bawaan tersebut sudah tersedia."),
};

export type JenisForm = keyof typeof FORM_TAMBAH;
export type IsiForm = Record<string, string>;
export type DataForm = { [J in JenisForm]: z.output<(typeof FORM_TAMBAH)[J]> };

/** `tanggal` = tanggal isian ditulis, yang menjadi tanggal masuk pekerjaan baru. */
export function periksaForm<J extends JenisForm>(jenis: J, isi: unknown, tanggal: string): { data: DataForm[J] } | { pesan: string } {
  const hasil = FORM_TAMBAH[jenis].safeParse(isi);
  if (!hasil.success) return { pesan: hasil.error.issues[0].message };
  const data = hasil.data as DataForm[J];
  const tolak = jenis === "pekerjaan" ? tolakJanji((data as DataForm["pekerjaan"]).janji_selesai, tanggal) : null;
  return tolak ? { pesan: tolak } : { data };
}
