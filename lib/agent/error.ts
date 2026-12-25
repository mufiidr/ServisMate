export type KodeError = "AI_BELUM_AKTIF" | "AI_SIBUK" | "AI_LAMBAT" | "FOTO_TIDAK_TERBACA" | "AGEN_GAGAL" | "VALIDASI" | "GANGGUAN";

/** Pesan persis dari spec pencatatan-transaksi & agen-pencatat. */
export const PESAN_ERROR: Record<KodeError, string> = {
  AI_BELUM_AKTIF: "Asisten AI belum diaktifkan. Isi GEMINI_API_KEY di .env.local.",
  AI_SIBUK: "Server AI sedang sibuk. Coba lagi sebentar lagi, atau pakai Isi Manual.",
  AI_LAMBAT: "Asisten AI sedang lambat merespons. Coba lagi sebentar lagi.",
  FOTO_TIDAK_TERBACA: "Foto struk kurang jelas. Coba foto ulang di tempat terang dan pastikan seluruh struk terlihat.",
  AGEN_GAGAL: "Asisten belum bisa memahami permintaan ini. Coba sebutkan barang, harga, dan pekerjaannya, atau pakai Isi Manual.",
  VALIDASI: "Data yang dikirim tidak valid.",
  GANGGUAN: "Layanan sedang gangguan. Coba lagi sebentar.",
};

export class AgenError extends Error {
  constructor(public kode: KodeError, detail?: string) {
    super(detail ?? PESAN_ERROR[kode]);
  }
}
