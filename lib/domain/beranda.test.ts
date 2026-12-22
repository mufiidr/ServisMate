import { describe, expect, it } from "vitest";
import { daftarTindakan, untungServisBulan, type Pekerjaan, type Peringatan, type TransaksiRingkas } from "./pekerjaan";

const p = (jenis: Peringatan["jenis"], jobId?: string): Peringatan => ({ jenis, jobId, pesan: `${jenis} ${jobId ?? ""}` });

describe("daftarTindakan", () => {
  it("urut prioritas dan satu baris per pekerjaan", () => {
    const hasil = daftarTindakan([
      p("piutang", "a"), p("belum_diambil", "a"), p("margin", "b"), p("margin", "a"), p("tren"), p("utang"), p("utang"), p("janji", "b"),
    ]);
    expect(hasil.map((t) => [t.jenis, t.jobId])).toEqual([
      ["janji", "b"], ["piutang", "a"], ["utang", undefined], ["utang", undefined], ["tren", undefined],
    ]);
    expect(hasil.map((t) => t.belumDiambil)).toEqual([false, true, false, false, false]);
  });
});

describe("untungServisBulan", () => {
  const job = (id: string, isi: Partial<Pekerjaan>) =>
    ({ id, pelanggan: "A", perangkat: "TV", status: "selesai", tarif_jasa: 100000, harga_sparepart: 0, tanggal_selesai: "2026-12-10", ...isi }) as Pekerjaan;
  const keluar = (job_id: string, total: number) =>
    ({ tanggal: "2026-11-30", total, tipe: "keluar", kategori: "Sparepart", job_id, menunggu_konfirmasi: false }) as TransaksiRingkas;

  it("hanya pekerjaan selesai atau lunas di bulan itu", () => {
    const jobs = [
      job("a", {}), job("b", { status: "dibayar" }), job("lalu", { tanggal_selesai: "2026-11-30" }),
      job("jalan", { status: "dikerjakan", tanggal_selesai: null }), job("batal", { status: "batal" }),
    ];
    expect(untungServisBulan(jobs, [keluar("a", 30000)], [], "2026-12")).toBe(170000);
  });

  it("bisa rugi", () => {
    expect(untungServisBulan([job("a", {})], [keluar("a", 130000)], [], "2026-12")).toBe(-30000);
  });
});
