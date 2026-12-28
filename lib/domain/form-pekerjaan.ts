import { z } from "zod";
import { STATUS_BISA_DIUBAH } from "./pekerjaan";
import { normalNomor } from "./pesan-pelanggan";

export const teksOpsional = z.string().trim().max(200).optional().transform((s) => s || null);

const rupiahBulat = (pesanNegatif: string) =>
  z.coerce.number({ message: "Harus angka" }).int("Harus angka bulat").min(0, pesanNegatif);

const dasar = {
  pelanggan: z.string().trim().min(1, "Nama pelanggan wajib diisi").max(100),
  no_hp: teksOpsional.transform(normalNomor),
  perangkat: z.string().trim().min(1, "Perangkat wajib diisi").max(100),
  kerusakan: teksOpsional,
  tarif_jasa: rupiahBulat("Tarif tidak boleh negatif"),
  harga_sparepart: rupiahBulat("Harga spare part tidak boleh negatif").default(0),
  merek_tipe: teksOpsional,
  nomor_seri: teksOpsional,
  kelengkapan: teksOpsional,
  kondisi_awal: teksOpsional,
  foto_perangkat: teksOpsional,
  // "" dari input date kosong -> null; dibandingkan dengan tanggal masuk di server (tolakJanji).
  janji_selesai: z.union([z.literal(""), z.iso.date("Tanggal jadwal pengambilan tidak valid")]).optional().transform((s) => s || null),
};

export const FormPekerjaan = z.object(dasar);

export const FormUbahPekerjaan = z.object({
  ...dasar,
  id: z.uuid("Pekerjaan tidak valid"),
  // Tidak dikirim untuk pekerjaan Lunas/Batal; server lalu mempertahankan status lama.
  status: z.enum(STATUS_BISA_DIUBAH, "Status tidak bisa dipilih di sini").optional(),
});

export const OngkosCek = rupiahBulat("Ongkos cek tidak boleh negatif");

/** Foto perangkat hanya boleh menunjuk folder milik pengguna sendiri di bucket struk. */
export function pathFotoValid(path: string, userId: string): boolean {
  return /^[\w-]+\/perangkat\/[\w-]+\.jpg$/.test(path) && path.startsWith(`${userId}/perangkat/`);
}
