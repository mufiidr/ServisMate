import { describe, expect, it } from "vitest";
import { hitungRingkasanKeuntungan, type TransaksiRingkas } from "./pekerjaan";
import { BATAS_KONTEKS, konteksAsisten, ringkasKeuangan, type JobAsisten } from "./ringkasan";

const job = (id: string, status: JobAsisten["status"], tarif: number, masuk = "2026-12-01"): JobAsisten => ({
  id,
  pelanggan: `Pelanggan ${id}`,
  perangkat: "TV",
  kerusakan: "mati total",
  status,
  tarif_jasa: tarif,
  harga_sparepart: 0,
  tanggal_selesai: status === "selesai" ? "2026-12-10" : null,
  tanggal_masuk: masuk,
});

const tx = (p: Partial<TransaksiRingkas> & Pick<TransaksiRingkas, "total" | "tipe">): TransaksiRingkas => ({
  tanggal: "2026-12-15",
  kategori: p.tipe === "masuk" ? "Ongkos Servis" : "Sparepart",
  job_id: null,
  menunggu_konfirmasi: false,
  ...p,
});

describe("ringkasKeuangan", () => {
  const jobs = [job("a", "selesai", 300_000), job("b", "dibayar", 200_000)];
  const transaksi = [
    tx({ tipe: "masuk", total: 200_000, job_id: "b" }),
    tx({ tipe: "masuk", total: 175_000, tanggal: "2026-11-20" }),
    tx({ tipe: "masuk", total: 50_000, menunggu_konfirmasi: true }),
    tx({ tipe: "keluar", total: 85_000, job_id: "a" }),
    tx({ tipe: "keluar", total: 85_000, menunggu_konfirmasi: true }),
    tx({ tipe: "keluar", total: 40_000, kategori: "Ambil Pribadi" }),
  ];

  it("sama dengan angka Beranda dan mengabaikan draf", () => {
    const r = ringkasKeuangan({ jobs, transaksi });
    const beranda = hitungRingkasanKeuntungan(jobs, transaksi);
    expect(r.pemasukan).toBe(375_000);
    expect(r.pengeluaranUsaha).toBe(85_000);
    expect(r.labaKas).toBe(beranda.labaKas);
    expect(r.diambilPribadi).toBe(40_000);
    expect(r.piutang).toBe(300_000);
  });

  it("filter bulan hanya menyaring arus kas, piutang tetap dari semua pembayaran", () => {
    const bayarLama = [...transaksi, tx({ tipe: "masuk", total: 100_000, job_id: "a", tanggal: "2026-11-02" })];
    const r = ringkasKeuangan({ jobs, transaksi: bayarLama, bulan: "2026-12" });
    expect(r.pemasukan).toBe(200_000);
    expect(r.piutang).toBe(200_000);
  });
});

describe("konteksAsisten", () => {
  it("membatasi daftar rinci tetapi menghitung total dari seluruh data", () => {
    const jobs = Array.from({ length: 500 }, (_, i) =>
      job(`j${i}`, (["diterima", "dikerjakan", "selesai", "dibayar"] as const)[i % 4], 100_000, `2026-${String((i % 12) + 1).padStart(2, "0")}-01`),
    );
    const transaksi = Array.from({ length: 2000 }, (_, i) =>
      tx({ tipe: i % 2 ? "masuk" : "keluar", total: 1_000, job_id: `j${i % 500}`, kategori: i % 2 ? "Ongkos Servis" : `Kategori ${i % 30}` }),
    );
    const stok = Array.from({ length: 50 }, (_, i) => ({ nama_item: `IC ${i}`, qty_sisa: i % 3, harga_beli: 5_000 }));

    const k = konteksAsisten({ jobs, transaksi, stok, hariIni: "2026-12-19" });

    expect(k.pekerjaan_aktif.length).toBeLessThanOrEqual(BATAS_KONTEKS.pekerjaanAktif);
    expect(k.piutang_terbesar.length).toBeLessThanOrEqual(BATAS_KONTEKS.piutang);
    expect(k.margin_terendah.length).toBeLessThanOrEqual(BATAS_KONTEKS.margin);
    expect(k.stok_menipis.length).toBeLessThanOrEqual(BATAS_KONTEKS.stok);
    expect(k.peringatan.length).toBeLessThanOrEqual(BATAS_KONTEKS.peringatan);
    expect(k.jumlah_pekerjaan.total).toBe(500);
    expect(k.keuangan_seluruh_waktu.pemasukan).toBe(1_000_000);
    expect(k.keuangan_seluruh_waktu.pengeluaranUsaha).toBe(1_000_000);
    expect(JSON.stringify(k).length).toBeLessThan(20_000);
  });

  it("pekerjaan aktif urut dari yang paling lama masuk", () => {
    const k = konteksAsisten({
      jobs: [job("baru", "dikerjakan", 1, "2026-12-10"), job("lama", "menunggu_sparepart", 1, "2026-11-01"), job("lunas", "dibayar", 1)],
      transaksi: [],
      hariIni: "2026-12-19",
    });
    expect(k.pekerjaan_aktif.map((p) => p.pelanggan)).toEqual(["Pelanggan lama", "Pelanggan baru"]);
  });
});
