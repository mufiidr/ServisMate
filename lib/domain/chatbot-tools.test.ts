import { describe, expect, it } from "vitest";
import type { Job, KlaimGaransi, Pemakaian, Pertanyaan, StokSparepart, Transaksi } from "../data";
import { jalankanToolChatbot, type DataChatbot } from "./chatbot-tools";
import { untungServisBulan } from "./pekerjaan";
import { konteksAsisten } from "./ringkasan";

const job = (overrides: Partial<Job> & Pick<Job, "id" | "pelanggan" | "perangkat" | "status">): Job => ({
  no_hp: null,
  kerusakan: null,
  tarif_jasa: 0,
  harga_sparepart: 0,
  tanggal_masuk: "2026-12-01",
  tanggal_selesai: null,
  garansi_hingga: null,
  janji_selesai: null,
  merek_tipe: null,
  nomor_seri: null,
  kelengkapan: null,
  kondisi_awal: null,
  foto_perangkat: null,
  created_at: "2026-12-01T00:00:00Z",
  ...overrides,
});

const tx = (overrides: Partial<Transaksi> & Pick<Transaksi, "id" | "total" | "tipe">): Transaksi => ({
  tanggal: "2026-12-15",
  toko: null,
  kategori: overrides.tipe === "masuk" ? "Ongkos Servis" : "Sparepart",
  job_id: null,
  metode: "tunai",
  tempo: false,
  tempo_lunas: null,
  input_method: "manual",
  status: "ok",
  menunggu_konfirmasi: false,
  catatan: null,
  created_at: "2026-12-15T00:00:00Z",
  jobs: null,
  transaction_items: [],
  agent_steps: [],
  ...overrides,
});

const dataContoh = (): DataChatbot => {
  const jobs: Job[] = [
    job({
      id: "j1",
      pelanggan: "Bu Rina",
      no_hp: "08123456789",
      perangkat: "TV",
      merek_tipe: "Samsung 32",
      kerusakan: "mati total",
      status: "selesai",
      tarif_jasa: 250_000,
      harga_sparepart: 150_000,
      tanggal_masuk: "2026-12-05",
      tanggal_selesai: "2026-12-10",
    }),
    job({
      id: "j2",
      pelanggan: "Pak Budi",
      perangkat: "Kulkas",
      status: "dibayar",
      tarif_jasa: 300_000,
      harga_sparepart: 200_000,
      tanggal_masuk: "2026-12-01",
      tanggal_selesai: "2026-12-04",
      garansi_hingga: "2027-01-04",
    }),
    job({
      id: "j3",
      pelanggan: "Bu Rina",
      perangkat: "Kipas Angin",
      status: "batal",
      tanggal_masuk: "2026-11-20",
    }),
    job({
      id: "j4",
      pelanggan: "Mas Andi",
      perangkat: "Laptop",
      status: "dikerjakan",
      tarif_jasa: 400_000,
      tanggal_masuk: "2026-12-18",
    }),
  ];

  const transaksiDetail: Transaksi[] = [
    tx({ id: "t1", tipe: "masuk", total: 500_000, job_id: "j2", metode: "transfer", tanggal: "2026-12-04" }),
    tx({ id: "t2", tipe: "masuk", total: 100_000, job_id: "j1", metode: "qris", tanggal: "2026-12-20" }),
    tx({
      id: "t3",
      tipe: "keluar",
      total: 80_000,
      toko: "Toko Jaya",
      tempo: true,
      tempo_lunas: null,
      tanggal: "2026-12-02",
      transaction_items: [{ id: "i1", nama_item: "IC Power", qty: 2, harga: 40_000, subtotal: 80_000, is_uncertain: false }],
    }),
    tx({
      id: "t4",
      tipe: "keluar",
      total: 35_000,
      toko: "Toko Sinar",
      tanggal: "2026-11-18",
      transaction_items: [{ id: "i2", nama_item: "IC Power", qty: 1, harga: 35_000, subtotal: 35_000, is_uncertain: false }],
    }),
    tx({
      id: "t5",
      tipe: "keluar",
      total: 50_000,
      toko: "Toko Draf",
      menunggu_konfirmasi: true,
      status: "perlu_dicek",
      tanggal: "2026-12-19",
    }),
  ];

  const stok: StokSparepart[] = [
    { id: "s1", nama_item: "Kapasitor 470uF", qty_sisa: 12, harga_beli: 2_500, updated_at: "2026-12-10" },
    { id: "s2", nama_item: "Relay 12V", qty_sisa: 1, harga_beli: 10_000, updated_at: "2026-12-10" },
  ];

  const pemakaian: Pemakaian[] = [
    { id: "p1", job_id: "j2", stock_item_id: "s1", nama_item: "Kapasitor 470uF", qty: 2, harga_beli: 2_500, created_at: "2026-12-03" },
  ];

  const klaimGaransi: KlaimGaransi[] = [
    { id: "k1", job_id: "j2", tanggal: "2026-12-15", keluhan: "dingin kurang", biaya_tambahan: 0, transaction_id: null, created_at: "2026-12-15" },
  ];

  const pertanyaan: Pertanyaan[] = [
    {
      id: "q1",
      jenis: "pekerjaan",
      pertanyaan: "Rp50.000 dari Toko Draf untuk pekerjaan mana?",
      alasan: "Belum ada pekerjaan cocok",
      pilihan: [],
      transactions: { id: "t5", toko: "Toko Draf", total: 50_000, kategori: "Sparepart" },
    },
  ];

  return {
    jobs,
    transaksiRingkas: transaksiDetail,
    transaksiDetail,
    stok,
    pemakaian,
    klaimGaransi,
    pertanyaan,
    hariIni: "2026-12-20",
  };
};

describe("jalankanToolChatbot", () => {
  it("cari_pekerjaan menemukan pelanggan selesai, lunas, batal, dan rincian lengkap", () => {
    const d = dataContoh();
    const lunas = jalankanToolChatbot("cari_pekerjaan", { status: "dibayar" }, d) as { total_cocok: number; daftar: { pelanggan: string; garansi_hingga: string; sparepart_dipakai: string[]; jumlah_klaim_garansi: number }[] };
    expect(lunas.total_cocok).toBe(1);
    expect(lunas.daftar[0].pelanggan).toBe("Pak Budi");
    expect(lunas.daftar[0].garansi_hingga).toBe("2027-01-04");
    expect(lunas.daftar[0].sparepart_dipakai).toEqual(["Kapasitor 470uF x2"]);
    expect(lunas.daftar[0].jumlah_klaim_garansi).toBe(1);

    const selesai = jalankanToolChatbot("cari_pekerjaan", { status: "selesai" }, d) as { daftar: { pelanggan: string; no_hp: string; sisa_tagihan: number }[] };
    expect(selesai.daftar[0]).toMatchObject({ pelanggan: "Bu Rina", no_hp: "08123456789", sisa_tagihan: 300_000 });

    const batal = jalankanToolChatbot("cari_pekerjaan", { status: "batal" }, d) as { total_cocok: number };
    expect(batal.total_cocok).toBe(1);

    const palingUntung = jalankanToolChatbot("cari_pekerjaan", { urut: "untung_tertinggi" }, d) as { daftar: { pelanggan: string; untung: number }[] };
    expect(palingUntung.daftar[0]).toMatchObject({ pelanggan: "Pak Budi", untung: 495_000 });
  });

  it("cari_transaksi mendukung filter metode, item, tanggal, dan draf", () => {
    const d = dataContoh();
    const draf = jalankanToolChatbot("cari_transaksi", { hanya_draf: true }, d) as { total_cocok: number; daftar: { toko: string }[] };
    expect(draf.total_cocok).toBe(1);
    expect(draf.daftar[0].toko).toBe("Toko Draf");

    const item = jalankanToolChatbot("cari_transaksi", { kata_kunci: "IC Power" }, d) as { total_cocok: number };
    expect(item.total_cocok).toBe(2);

    const qris = jalankanToolChatbot("cari_transaksi", { metode: "qris" }, d) as { total_cocok: number; daftar: { total: number }[] };
    expect(qris.total_cocok).toBe(1);
    expect(qris.daftar[0].total).toBe(100_000);
  });

  it("cari_transaksi mengenali nama kategori yang tampil di layar", () => {
    const d = dataContoh();
    const jumlah = (args: object) => (jalankanToolChatbot("cari_transaksi", args, d) as { total_cocok: number }).total_cocok;
    expect(jumlah({ kategori: "Sparepart" })).toBeGreaterThan(0);
    expect(jumlah({ kategori: "Spare Part" })).toBe(jumlah({ kategori: "Sparepart" }));
    expect(jumlah({ kata_kunci: "Spare Part" })).toBeGreaterThan(0);
  });

  it("untung bulan ini sama dengan Beranda dan untung seluruh waktu tidak diberi label periode", () => {
    const d = dataContoh();
    d.jobs = d.jobs.map((j, i) => (i === 0 ? { ...j, status: "dibayar", tanggal_selesai: `${d.hariIni.slice(0, 7)}-01` } : j));
    const beranda = untungServisBulan(d.jobs, d.transaksiRingkas, d.pemakaian, d.hariIni.slice(0, 7));
    expect(beranda).not.toBe(0);
    const periode = (p: string) => jalankanToolChatbot("ringkasan_periode", { periode: p }, d) as { keuangan: { untungPekerjaan?: number }; untung_servis_bulan_ini?: number };
    expect(periode("bulan_ini").untung_servis_bulan_ini).toBe(beranda);
    expect(periode("bulan_ini").keuangan.untungPekerjaan).toBeUndefined();
    expect(periode("semua").keuangan.untungPekerjaan).toBeTypeOf("number");
    const k = konteksAsisten({ jobs: d.jobs, transaksi: d.transaksiRingkas, pemakaian: d.pemakaian, hariIni: d.hariIni });
    expect(k.untung_servis_bulan_ini).toBe(beranda);
    expect(k.keuangan_bulan_ini.untungPekerjaan).toBeUndefined();
  });

  it("cek_utang_toko mengelompokkan utang per toko beserta umur hari", () => {
    const d = dataContoh();
    const res = jalankanToolChatbot("cek_utang_toko", {}, d) as {
      total_utang_semua_toko: number;
      per_toko: { toko: string; total: number; umur_hari_tertua: number }[];
    };
    expect(res.total_utang_semua_toko).toBe(80_000);
    expect(res.per_toko[0]).toMatchObject({ toko: "Toko Jaya", total: 80_000, umur_hari_tertua: 18 });
  });

  it("cek_stok menampilkan stok aman > 2 dan total nilai stok", () => {
    const d = dataContoh();
    const res = jalankanToolChatbot("cek_stok", { kata_kunci: "kapasitor" }, d) as {
      total_nilai_stok: number;
      daftar: { nama_item: string; qty_sisa: number; status_stok: string }[];
    };
    expect(res.total_nilai_stok).toBe(40_000);
    expect(res.daftar[0]).toMatchObject({ nama_item: "Kapasitor 470uF", qty_sisa: 12, status_stok: "aman" });
  });

  it("ringkasan_periode menghitung hari ini, bulan lalu, dan rincian metode pembayaran", () => {
    const d = dataContoh();
    const hari = jalankanToolChatbot("ringkasan_periode", { periode: "hari_ini" }, d) as {
      keuangan: { pemasukan: number };
      metode_pembayaran: { transfer_qris_masuk: number; tunai_masuk: number };
    };
    expect(hari.keuangan.pemasukan).toBe(100_000);
    expect(hari.metode_pembayaran.transfer_qris_masuk).toBe(100_000);
    expect(hari.metode_pembayaran.tunai_masuk).toBe(0);

    const lalu = jalankanToolChatbot("ringkasan_periode", { periode: "bulan_lalu" }, d) as {
      keuangan: { pengeluaranUsaha: number };
      belanja_per_kategori: Record<string, number>;
    };
    expect(lalu.keuangan.pengeluaranUsaha).toBe(35_000);
    expect(lalu.belanja_per_kategori.Sparepart).toBe(35_000);
  });

  it("cek_klaim_garansi_dan_draf mengembalikan klaim garansi dan isi pertanyaan menunggu", () => {
    const d = dataContoh();
    const res = jalankanToolChatbot("cek_klaim_garansi_dan_draf", {}, d) as {
      jumlah_klaim_garansi: number;
      klaim_garansi: { pelanggan: string; keluhan: string }[];
      jumlah_pertanyaan_menunggu: number;
      pertanyaan_agen_menunggu: { toko: string }[];
    };
    expect(res.jumlah_klaim_garansi).toBe(1);
    expect(res.klaim_garansi[0]).toMatchObject({ pelanggan: "Pak Budi", keluhan: "dingin kurang" });
    expect(res.jumlah_pertanyaan_menunggu).toBe(1);
    expect(res.pertanyaan_agen_menunggu[0].toko).toBe("Toko Draf");
  });

  it("ringkasan_pelanggan_dan_harga menemukan pelanggan tersering dan toko termurah", () => {
    const d = dataContoh();
    const pelanggan = jalankanToolChatbot("ringkasan_pelanggan_dan_harga", { fokus: "pelanggan" }, d) as {
      daftar: { pelanggan: string; jumlah_servis: number }[];
    };
    expect(pelanggan.daftar[0]).toMatchObject({ pelanggan: "Bu Rina", jumlah_servis: 2 });

    const harga = jalankanToolChatbot("ringkasan_pelanggan_dan_harga", { fokus: "harga_barang", kata_kunci: "IC Power" }, d) as {
      termurah: { toko: string; harga: number };
    };
    expect(harga.termurah).toMatchObject({ toko: "Toko Sinar", harga: 35_000 });
  });
});
