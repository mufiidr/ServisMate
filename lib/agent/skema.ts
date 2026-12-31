import { z } from "zod";
import { KATEGORI_KELUAR } from "../domain/uang";

const rupiahBulat = z.number().int().nonnegative();
const tanggalIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "format YYYY-MM-DD");

/** Keluaran tool baca_struk (proposal V4 §3.5). Dipakai sebagai responseJsonSchema DAN validasi server. */
export const HasilBacaStruk = z.object({
  terbaca: z.boolean().describe("false jika gambar bukan struk atau total tidak bisa dibaca"),
  merchant_name: z.string().describe("Nama toko persis seperti di struk"),
  transaction_date: tanggalIso.nullable().describe("Tanggal struk; null jika tidak ada"),
  items: z.array(
    z.object({
      item_name: z.string(),
      quantity: z.number().int().positive(),
      unit_price: rupiahBulat,
      subtotal: rupiahBulat,
      category: z.enum(KATEGORI_KELUAR),
      is_uncertain: z.boolean().describe("true jika angka/nama item buram atau ditebak"),
    }),
  ),
  diskon: rupiahBulat.default(0).describe("Jumlah potongan harga yang tertulis dan belum dikurangkan dari subtotal item, ditulis positif; 0 jika tidak ada"),
  biaya_lain: rupiahBulat.default(0).describe("Jumlah biaya di luar barang yang menambah total: ongkir, pajak, layanan; 0 jika tidak ada"),
  total_amount: rupiahBulat.describe("Jumlah yang harus dibayar, bukan subtotal, uang tunai, atau kembalian"),
  confidence: z.number().min(0).max(1),
});
export type HasilBacaStruk = z.infer<typeof HasilBacaStruk>;

export const ArgsCekAturan = z.object({ toko: z.string().min(1) });
export const ArgsCekDuplikat = z.object({ toko: z.string().min(1), tanggal: tanggalIso, total: z.number().int().positive() });

export const ArgsSimpan = z.object({
  toko: z.string().describe("Nama toko/tempat; kosongkan jika tidak disebut").default(""),
  tanggal: tanggalIso.optional().describe("Tanggal transaksi; kosong = hari ini"),
  total: z.number().int().positive().describe("Total rupiah bulat"),
  kategori: z.enum(KATEGORI_KELUAR),
  nama_item: z.string().optional().describe("Untuk input chat: nama barang yang dibeli"),
  kandidat_job_ids: z.array(z.string()).default([]).describe("Id pekerjaan aktif yang cocok, urut dari paling mungkin. Kosong jika untuk stok."),
  alasan: z.string().describe("Alasan singkat dalam Bahasa Indonesia, mis. 'karena kerusakannya di bagian power'"),
  pertanyaan: z.string().optional().describe("Pertanyaan untuk teknisi bila perlu konfirmasi"),
});
export type ArgsSimpan = z.infer<typeof ArgsSimpan>;

export const toJson = (s: z.ZodType) => z.toJSONSchema(s, { io: "input" });
