import type { StatusPekerjaan } from "./pekerjaan";
import { rupiah, tanggalId } from "./uang";

/** Kode negara isian Nomor Telepon; tahap ini hanya Indonesia (spec pekerjaan-servis). */
export const KODE_NEGARA = [{ kode: "62", bendera: "🇮🇩", nama: "Indonesia" }] as const;

/** Nomor apa pun ("0812…", "62812…", "+62 812…") -> "+62812…", atau null bila tanpa digit. */
export function normalNomor(noHp: string | null | undefined): string | null {
  const digit = (noHp ?? "").replace(/\D/g, "");
  if (!digit) return null;
  if (digit.startsWith("0")) return `+62${digit.slice(1)}`;
  return KODE_NEGARA.some((k) => digit.startsWith(k.kode)) ? `+${digit}` : `+62${digit}`;
}

/** Nomor tersimpan -> bagian lokal tanpa kode negara dan tanpa awalan 0, untuk nilai awal form. */
export function nomorLokal(noHp: string | null | undefined): string {
  return (normalNomor(noHp) ?? "").replace(/^\+62/, "");
}

/** "0812-3456-7890" -> "6281234567890"; kosong bila tidak ada digit. */
export function nomorWa(noHp: string | null): string {
  const digit = (noHp ?? "").replace(/\D/g, "");
  if (!digit) return "";
  if (digit.startsWith("0")) return `62${digit.slice(1)}`;
  if (digit.startsWith("62")) return digit;
  return `62${digit}`;
}

export const urlWa = (noHp: string | null, teks: string) => `https://wa.me/${nomorWa(noHp)}?text=${encodeURIComponent(teks)}`;

/** Nota hanya untuk pekerjaan yang siap diambil atau lunas (spec nota-pelanggan). */
export const notaTersedia = (status: StatusPekerjaan) => status === "selesai" || status === "dibayar";

export type DataNota = {
  pelanggan: string;
  perangkat: string;
  kerusakan: string | null;
  status: StatusPekerjaan;
  tarifJasa: number;
  hargaSparepart: number;
  garansiHingga: string | null;
  /** Hanya nama item: harga modal dan toko sengaja tidak masuk ke nota. */
  namaSparepart: string[];
  /** Pembayaran yang sudah masuk (DP/cicilan). */
  sudahDibayar?: number;
};

export function teksNota(d: DataNota): string {
  const total = d.tarifJasa + d.hargaSparepart;
  const dibayar = d.sudahDibayar ?? 0;
  const sebagian = d.status !== "dibayar" && dibayar > 0 && dibayar < total;
  const baris: (string | null)[] = [
    "*NOTA SERVIS ELEKTRONIK — ServisMate*",
    `Pelanggan: ${d.pelanggan}`,
    `Perangkat: ${d.perangkat}${d.kerusakan ? ` (${d.kerusakan})` : ""}`,
    "",
    `Jasa servis: ${rupiah(d.tarifJasa)}`,
    d.hargaSparepart > 0 ? `Spare Part: ${rupiah(d.hargaSparepart)}` : null,
    ...(d.hargaSparepart > 0 ? d.namaSparepart.map((n) => `- ${n}`) : []),
    "",
    `*Total Tagihan: ${rupiah(total)}*`,
    sebagian ? `Sudah dibayar: ${rupiah(dibayar)}` : null,
    sebagian ? `*Sisa: ${rupiah(total - dibayar)}*` : null,
    `Status: ${d.status === "dibayar" ? "LUNAS" : sebagian ? "Menunggu Pelunasan" : "Menunggu Pembayaran"}`,
    d.garansiHingga ? `Garansi servis berlaku s/d ${tanggalId(d.garansiHingga)}` : null,
    "",
    "Terima kasih telah mempercayakan servis kepada kami.",
  ];
  return baris.filter((x) => x !== null).join("\n");
}

export type DataTandaTerima = {
  pelanggan: string;
  perangkat: string;
  kerusakan: string | null;
  tanggalMasuk: string;
  merekTipe: string | null;
  nomorSeri: string | null;
  kelengkapan: string | null;
  kondisiAwal: string | null;
  janjiSelesai?: string | null;
};

export function teksTandaTerima(d: DataTandaTerima): string {
  const baris: (string | null)[] = [
    "*Tanda Terima Servis — ServisMate*",
    `Tanggal masuk: ${tanggalId(d.tanggalMasuk)}`,
    `Pelanggan: ${d.pelanggan}`,
    `Perangkat: ${d.perangkat}`,
    d.janjiSelesai ? `Perkiraan selesai: ${tanggalId(d.janjiSelesai)}` : null,
    d.merekTipe ? `Merek & Tipe: ${d.merekTipe}` : null,
    d.nomorSeri ? `Nomor Seri/IMEI: ${d.nomorSeri}` : null,
    d.kerusakan ? `Keluhan: ${d.kerusakan}` : null,
    d.kelengkapan ? `Kelengkapan Barang: ${d.kelengkapan}` : null,
    d.kondisiAwal ? `Kondisi Fisik Awal: ${d.kondisiAwal}` : null,
    "",
    "Simpan pesan ini sebagai bukti saat mengambil perangkat.",
  ];
  return baris.filter((x) => x !== null).join("\n");
}

/** Pengingat barang siap diambil (spec pesan-pelanggan: Pesan pengingat pengambilan); nominal dihilangkan bila lunas. */
export function teksPengingatAmbil(d: { pelanggan: string; perangkat: string; tanggalSelesai: string; belumDibayar: number }): string {
  return [
    `Halo ${d.pelanggan}, ${d.perangkat} Anda sudah selesai sejak ${tanggalId(d.tanggalSelesai)} dan bisa diambil kapan saja.`,
    d.belumDibayar > 0 ? `Tagihan yang belum dibayar: ${rupiah(d.belumDibayar)}.` : null,
    "Terima kasih.",
  ]
    .filter((x) => x !== null)
    .join("\n");
}
