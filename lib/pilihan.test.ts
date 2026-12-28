import { describe, expect, it } from "vitest";
import type { Catatan } from "./antrean";
import { gabungAntrean, PILIHAN_KOSONG, ringkasCatatan, susunPilihan } from "./pilihan";

const job = (id: string, status: string, tambahan = {}) =>
  ({ id, pelanggan: "Pak Budi", perangkat: "Kulkas", status, tarif_jasa: 100000, harga_sparepart: 50000, tanggal_selesai: null, garansi_hingga: null, no_hp: "+628123456789", ...tambahan }) as never;

describe("susunPilihan", () => {
  it("memuat sisa tagihan tanpa nomor telepon, tanpa pekerjaan batal dan lunas yang garansinya habis", () => {
    const tx = [{ tanggal: "2026-12-01", total: 60000, tipe: "masuk", kategori: "Ongkos Servis", job_id: "a", menunggu_konfirmasi: false }] as never;
    const jobs = [job("a", "selesai"), job("b", "batal"), job("c", "dibayar", { garansi_hingga: "2026-12-27" }), job("d", "dibayar", { garansi_hingga: "2026-12-28" })];
    const p = susunPilihan(jobs, tx, [{ id: "s", nama_item: "Relay", qty_sisa: 2, harga_beli: 5000 } as never], [{ name: "Kurir", tipe: "keluar" }], "2026-12-28");
    expect(p.pekerjaan.map((j) => [j.id, j.sisa])).toEqual([["a", 90000], ["d", 150000]]);
    expect(p).toMatchObject({ stok: [{ id: "s", nama_item: "Relay", qty_sisa: 2 }], keluar: ["Kurir"], masuk: [] });
    expect(JSON.stringify(p)).not.toContain("628123456789");
  });
});

describe("gabungAntrean", () => {
  it("pekerjaan offline bisa dipilih dan DP yang menunggu mengurangi sisanya", () => {
    const baris = (c: Partial<Catatan>) => ({ dibuat: "", pemilik: "u", gagal: false, ...c }) as Catatan;
    const antrean = [
      baris({ id: "j", jenis: "pekerjaan", isi: { pelanggan: "Bu Rina", perangkat: "TV", tarif_jasa: "200000", harga_sparepart: "0" } }),
      baris({ id: "p", jenis: "pembayaran", isi: { job_id: "j", total: "50000" } }),
    ];
    expect(gabungAntrean(PILIHAN_KOSONG, antrean).pekerjaan).toEqual([{ id: "j", nama: "Servis TV Bu Rina", status: "diterima", sisa: 150000 }]);
    const pilihan = gabungAntrean(PILIHAN_KOSONG, antrean);
    expect(antrean.map((c) => ringkasCatatan(c, pilihan))).toEqual(["Pekerjaan baru: TV Bu Rina", "Pembayaran Rp50.000 · Servis TV Bu Rina"]);
  });
});
