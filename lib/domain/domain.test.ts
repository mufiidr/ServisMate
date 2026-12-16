import { describe, expect, it } from "vitest";
import { putuskan, totalCocok, type FaktaOtonomi } from "./otonomi";
import { hitungPeringatan, hitungRingkasanKeuntungan, labelUntung, untungPekerjaan, type Pekerjaan, type TransaksiRingkas } from "./pekerjaan";
import { rupiah, tanggalId } from "./uang";

const keluar = (total: number, job_id: string | null, tanggal = "2026-12-10", kategori = "Sparepart"): TransaksiRingkas => ({
  total, job_id, tanggal, kategori, tipe: "keluar", menunggu_konfirmasi: false,
});

describe("uang", () => {
  it("format rupiah dan tanggal", () => {
    expect(rupiah(85000)).toBe("Rp85.000");
    expect(rupiah(-30000)).toBe("-Rp30.000");
    expect(tanggalId("2026-12-10")).toBe("10 Des 2026");
  });
});

describe("untung per pekerjaan", () => {
  it("untung dan rugi sesuai spec", () => {
    expect(labelUntung(untungPekerjaan({ id: "a", tarif_jasa: 150000 }, [keluar(85000, "a")]))).toBe("Untung Rp65.000");
    expect(labelUntung(untungPekerjaan({ id: "a", tarif_jasa: 100000 }, [keluar(130000, "a")]))).toBe("Rugi Rp30.000");
  });

  it("mengabaikan transaksi pekerjaan lain, pemasukan, dan yang menunggu konfirmasi", () => {
    const t = [keluar(10000, "b"), { ...keluar(50000, "a"), tipe: "masuk" as const }, { ...keluar(20000, "a"), menunggu_konfirmasi: true }];
    expect(untungPekerjaan({ id: "a", tarif_jasa: 100000 }, t)).toBe(100000);
  });
});

describe("validasi total", () => {
  it("total tidak cocok", () => {
    expect(totalCocok([{ subtotal: 65000 }, { subtotal: 20000 }], 90000)).toBe(false);
    expect(totalCocok([{ subtotal: 65000 }, { subtotal: 20000 }], 85000)).toBe(true);
  });
});

describe("aturan otonomi", () => {
  const dasar: FaktaOtonomi = {
    sumber: "foto", aturanAda: true, jumlahKandidat: 1, confidence: 0.9,
    adaItemRagu: false, totalCocok: true, duplikat: false, total: 45000,
  };
  it("yakin: aturan ada, satu kandidat, data jelas", () => expect(putuskan(dasar)).toBe("yakin"));
  it("ragu: toko baru", () => expect(putuskan({ ...dasar, aturanAda: false })).toBe("ragu"));
  it("ragu: dua kandidat walau model ingin simpan", () => expect(putuskan({ ...dasar, jumlahKandidat: 2 })).toBe("ragu"));
  it("ragu: angka buram atau total tidak cocok", () => {
    expect(putuskan({ ...dasar, adaItemRagu: true })).toBe("ragu");
    expect(putuskan({ ...dasar, totalCocok: false })).toBe("ragu");
    expect(putuskan({ ...dasar, confidence: 0.5 })).toBe("ragu");
  });
  it("berisiko: duplikat atau nominal ≥ Rp1.000.000", () => {
    expect(putuskan({ ...dasar, duplikat: true })).toBe("berisiko");
    expect(putuskan({ ...dasar, total: 1_250_000 })).toBe("berisiko");
  });
  it("chat yang menyebut pekerjaan tidak butuh aturan toko", () =>
    expect(putuskan({ ...dasar, sumber: "chat", aturanAda: false })).toBe("yakin"));
});

describe("peringatan beranda", () => {
  const job = (p: Partial<Pekerjaan>): Pekerjaan => ({
    id: "x", pelanggan: "X", perangkat: "Y", status: "dikerjakan", tarif_jasa: 0, tanggal_selesai: null, ...p,
  });

  it("piutang 5 hari", () => {
    const p = hitungPeringatan(
      [job({ id: "k", pelanggan: "Pak Budi", perangkat: "Kulkas", status: "selesai", tarif_jasa: 300000, tanggal_selesai: "2026-12-07" })],
      [], "2026-12-12");
    expect(p.map((x) => x.pesan)).toContain("Servis Kulkas Pak Budi selesai 5 hari lalu, belum dibayar Rp300.000.");
  });

  it("piutang < 3 hari tidak diperingatkan", () => {
    const p = hitungPeringatan([job({ status: "selesai", tarif_jasa: 1, tanggal_selesai: "2026-12-11" })], [], "2026-12-12");
    expect(p).toHaveLength(0);
  });

  it("margin tipis", () => {
    const p = hitungPeringatan([job({ id: "h", pelanggan: "Andi", perangkat: "HP", tarif_jasa: 200000 })], [keluar(180000, "h")], "2026-12-12");
    expect(p.map((x) => x.pesan)).toContain("Servis HP Andi: sparepart Rp180.000, tarif Rp200.000, untung hanya Rp20.000.");
  });

  it("tren sparepart naik 40%", () => {
    const t = [keluar(140000, null, "2026-12-10"), keluar(100000, null, "2026-12-01")];
    expect(hitungPeringatan([], t, "2026-12-12").map((x) => x.pesan)).toEqual(["Pengeluaran sparepart minggu ini naik 40%."]);
  });

  it("tanpa data minggu lalu tidak ada tren", () => {
    expect(hitungPeringatan([], [keluar(140000, null, "2026-12-10")], "2026-12-12")).toHaveLength(0);
  });
});

describe("ringkasan keuntungan beranda", () => {
  it("menghitung pemasukan, pengeluaran, laba kas, dan estimasi untung pekerjaan", () => {
    const jobs = [
      { id: "a", tarif_jasa: 250000 },
      { id: "b", tarif_jasa: 300000 },
    ];
    const t: TransaksiRingkas[] = [
      { tanggal: "2026-12-10", total: 250000, tipe: "masuk", kategori: "Ongkos Servis", job_id: "a", menunggu_konfirmasi: false },
      keluar(150000, "a"),
      keluar(35000, "b"),
      keluar(20000, null),
      { ...keluar(99999, "b"), menunggu_konfirmasi: true },
    ];
    expect(hitungRingkasanKeuntungan(jobs, t)).toEqual({
      pemasukan: 250000,
      pengeluaran: 205000,
      labaKas: 45000,
      untungPekerjaan: 365000,
    });
  });
});

