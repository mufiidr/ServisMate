import { describe, expect, it } from "vitest";
import { nomorLokal, nomorWa, normalNomor, notaTersedia, teksNota, teksPengingatAmbil, teksTandaTerima, urlWa, type DataNota } from "./pesan-pelanggan";

const nota = (p: Partial<DataNota>): DataNota => ({
  pelanggan: "Bu Rina", perangkat: "TV LED 32 inci", kerusakan: null, status: "selesai",
  tarifJasa: 150000, hargaSparepart: 0, garansiHingga: null, namaSparepart: [], ...p,
});

describe("nomor WhatsApp", () => {
  it("normalisasi ke 62", () => {
    expect(nomorWa("0812-3456-7890")).toBe("6281234567890");
    expect(nomorWa("+62 812 3456 7890")).toBe("6281234567890");
    expect(nomorWa(null)).toBe("");
    expect(urlWa("0812-3456-7890", "a b")).toBe("https://wa.me/6281234567890?text=a%20b");
  });
});

describe("nota tagihan", () => {
  it("nota dengan spare part", () => {
    const t = teksNota(nota({ hargaSparepart: 120000 }));
    expect(t).toContain("Jasa servis: Rp150.000");
    expect(t).toContain("Spare Part: Rp120.000");
    expect(t).toContain("Total Tagihan: Rp270.000");
    expect(t).toContain("Status: Menunggu Pembayaran");
  });

  it("nota setelah DP", () => {
    const t = teksNota(nota({ hargaSparepart: 120000, sudahDibayar: 100000 }));
    expect(t).toContain("Total Tagihan: Rp270.000");
    expect(t).toContain("Sudah dibayar: Rp100.000");
    expect(t).toContain("Sisa: Rp170.000");
    expect(t).toContain("Status: Menunggu Pelunasan");
  });

  it("nota lunas tidak menampilkan sisa", () => {
    const t = teksNota(nota({ status: "dibayar", sudahDibayar: 150000 }));
    expect(t).not.toContain("Sisa");
    expect(t).toContain("Status: LUNAS");
  });

  it("nota tanpa spare part", () => {
    const t = teksNota(nota({ tarifJasa: 100000, status: "dibayar" }));
    expect(t).toContain("Jasa servis: Rp100.000");
    expect(t).toContain("Total Tagihan: Rp100.000");
    expect(t).toContain("Status: LUNAS");
    expect(t).not.toContain("Sparepart");
  });

  it("pengeluaran tidak bocor: hanya nama item, tanpa harga modal dan toko", () => {
    const t = teksNota(nota({ hargaSparepart: 120000, namaSparepart: ["Kapasitor 450V"] }));
    expect(t).toContain("Kapasitor 450V");
    expect(t).toContain("Spare Part: Rp120.000");
    expect(t).not.toContain("Rp85.000");
    expect(t).not.toContain("Toko Jaya Elektronik");
  });

  it("tersedia hanya untuk siap diambil dan lunas", () => {
    expect(notaTersedia("selesai")).toBe(true);
    expect(notaTersedia("dibayar")).toBe(true);
    expect(notaTersedia("dikerjakan")).toBe(false);
    expect(notaTersedia("batal")).toBe(false);
  });
});

describe("tanda terima", () => {
  const dasar = {
    pelanggan: "Bu Rina", perangkat: "TV LED 32 inci", kerusakan: "Mati total", tanggalMasuk: "2026-12-10",
    merekTipe: "LG 32LM550", nomorSeri: null, kelengkapan: "Remote, kabel power", kondisiAwal: "Lecet di pojok kiri bawah",
  };
  it("memuat identitas dan hanya data penerimaan yang terisi", () => {
    const t = teksTandaTerima(dasar);
    expect(t).toContain("Tanda Terima Servis");
    expect(t).toContain("Bu Rina");
    expect(t).toContain("TV LED 32 inci");
    expect(t).toContain("Tanggal masuk: 10 Des 2026");
    expect(t).toContain("Merek & Tipe: LG 32LM550");
    expect(t).toContain("Kelengkapan Barang: Remote, kabel power");
    expect(t).not.toContain("IMEI");
    expect(t).not.toContain("Perkiraan selesai");
  });

  it("memuat perkiraan selesai bila janji terisi", () => {
    expect(teksTandaTerima({ ...dasar, janjiSelesai: "2026-12-18" })).toContain("Perkiraan selesai: 18 Des 2026");
  });
});

describe("pengingat ambil", () => {
  const dasar = { pelanggan: "Pak Budi", perangkat: "Kulkas", tanggalSelesai: "2026-11-15" };
  it("memuat sapaan, perangkat, tanggal, dan tagihan", () => {
    const t = teksPengingatAmbil({ ...dasar, belumDibayar: 300000 });
    expect(t).toContain("Pak Budi");
    expect(t).toContain("Kulkas");
    expect(t).toContain("sudah selesai sejak 15 Nov 2026");
    expect(t).toContain("Rp300.000");
    expect(urlWa("0812-3456-7890", t)).toMatch(/^https:\/\/wa\.me\/6281234567890\?text=/);
  });
  it("tanpa nominal bila tidak ada tagihan", () => {
    expect(teksPengingatAmbil({ ...dasar, belumDibayar: 0 })).not.toContain("Rp");
  });
});

describe("nomor telepon +62", () => {
  it("menormalkan ke format internasional", () => {
    expect(normalNomor("081234567890")).toBe("+6281234567890");
    expect(normalNomor("+62 812-3456-7890")).toBe("+6281234567890");
    expect(normalNomor("81234567890")).toBe("+6281234567890");
    expect(normalNomor("")).toBeNull();
    expect(normalNomor(null)).toBeNull();
  });
  it("memecah nomor lama untuk form ubah", () => {
    expect(nomorLokal("0812345")).toBe("812345");
    expect(nomorLokal("+62812345")).toBe("812345");
    expect(nomorLokal(null)).toBe("");
  });
  it("tautan WA tetap benar untuk nomor tersimpan", () => {
    expect(nomorWa(normalNomor("081234567890"))).toBe("6281234567890");
  });
});
