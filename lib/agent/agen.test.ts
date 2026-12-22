import { describe, expect, it } from "vitest";
import { jalankanAgen, type JobAktif, type Llm, type PanggilanTool, type Repo, type TransaksiBaru } from "./agen";
import { AgenError } from "./error";

const JOB_TV = { id: "tv", pelanggan: "Bu Rina", perangkat: "TV", kerusakan: "mati total, bagian power" };
const JOB_KULKAS = { id: "kulkas", pelanggan: "Pak Budi", perangkat: "Kulkas", kerusakan: "tidak dingin" };

const STRUK = {
  terbaca: true,
  merchant_name: "Toko Jaya Elektronik",
  transaction_date: "2026-12-10",
  items: [
    { item_name: "IC Power STR-W6252", quantity: 1, unit_price: 65000, subtotal: 65000, category: "Sparepart", is_uncertain: false },
    { item_name: "Timah Solder", quantity: 1, unit_price: 20000, subtotal: 20000, category: "Bahan Habis Pakai", is_uncertain: false },
  ],
  total_amount: 85000,
  confidence: 0.9,
};

function repoTiruan(opsi: { aturan?: string; duplikat?: boolean; jobs?: JobAktif[] } = {}) {
  const tersimpan: TransaksiBaru[] = [];
  const repo: Repo = {
    jobsAktif: async () => opsi.jobs ?? [JOB_TV, JOB_KULKAS],
    aturan: async () => opsi.aturan ?? null,
    cariDuplikat: async () => (opsi.duplikat ? { id: "lama" } : null),
    unduhFoto: async () => ({ base64: "AAAA", mime: "image/jpeg" }),
    simpanReceipt: async () => "r1",
    simpanTransaksi: async (t) => {
      tersimpan.push(t);
      return { transaksiId: "t1", pertanyaanId: t.pertanyaan ? "q1" : null };
    },
  };
  return { repo, tersimpan };
}

/** Model tiruan: setiap giliran mengembalikan daftar panggilan tool berikutnya. */
function llmTiruan(giliran: PanggilanTool[][], struk: unknown = STRUK): Llm {
  let i = 0;
  return {
    giliran: async () => ({ content: { role: "model", parts: [] }, calls: giliran[i++] ?? [] }),
    bacaStruk: async () => struk,
  };
}

const simpan = (kandidat: string[], extra: Record<string, unknown> = {}): PanggilanTool => ({
  name: "simpan_transaksi",
  args: { toko: "Toko Jaya Elektronik", total: 85000, kategori: "Sparepart", kandidat_job_ids: kandidat, alasan: "karena kerusakannya di bagian power", ...extra },
});

const alurFoto = (akhir: PanggilanTool) => [
  [{ name: "baca_struk", args: {} }],
  [{ name: "cari_pekerjaan_aktif", args: {} }, { name: "cek_aturan", args: { toko: "Toko Jaya Elektronik" } }, { name: "cek_duplikat", args: { toko: "Toko Jaya Elektronik", tanggal: "2026-12-10", total: 85000 } }],
  [akhir],
];

describe("agen pencatat", () => {
  it("pekerjaan menunggu spare part jadi kandidat → yakin bila satu-satunya", async () => {
    const { repo, tersimpan } = repoTiruan({ aturan: "Sparepart", jobs: [{ ...JOB_KULKAS, status: "menunggu_sparepart" }] });
    const hasil = await jalankanAgen({ jenis: "foto", path: "u/1.jpg" }, repo, llmTiruan(alurFoto(simpan(["kulkas"]))));
    expect(hasil.keputusan).toBe("yakin");
    expect(tersimpan[0].job_id).toBe("kulkas");
  });

  it("id pekerjaan batal/lunas (tidak ada di daftar aktif) diabaikan → ragu", async () => {
    // Repo hanya mengembalikan STATUS_AKTIF, jadi pekerjaan TV yang batal tidak ada di daftar.
    const { repo, tersimpan } = repoTiruan({ aturan: "Sparepart", jobs: [{ ...JOB_KULKAS, status: "dikerjakan" }] });
    const hasil = await jalankanAgen({ jenis: "foto", path: "u/1.jpg" }, repo, llmTiruan(alurFoto(simpan(["tv"]))));
    expect(hasil.keputusan).toBe("ragu");
    expect(tersimpan[0].job_id).toBeNull();
  });

  it("toko baru → ragu, kartu pertanyaan dengan tebakan dan alasan", async () => {
    const { repo, tersimpan } = repoTiruan();
    const hasil = await jalankanAgen({ jenis: "foto", path: "u/1.jpg" }, repo, llmTiruan(alurFoto(simpan(["tv"]))));
    expect(hasil.keputusan).toBe("ragu");
    const t = tersimpan[0];
    expect(t.menunggu_konfirmasi).toBe(true);
    expect(t.job_id).toBeNull();
    expect(t.pertanyaan?.pertanyaan).toContain("sepertinya untuk Servis TV Bu Rina");
    expect(t.pertanyaan?.pilihan.map((p) => p.label)).toEqual(["Servis TV Bu Rina", "Servis Kulkas Pak Budi", "Pekerjaan lain", "Stok spare part (tanpa pekerjaan)"]);
    expect(t.langkah.at(-1)).toEqual({ aksi: "Menunggu konfirmasi kamu", selesai: false });
    expect(t.langkah[0].aksi).toBe("Membaca struk (2 barang, total Rp85.000)");
  });

  it("aturan ada + satu kandidat → yakin, simpan otomatis dan kaitkan pekerjaan", async () => {
    const { repo, tersimpan } = repoTiruan({ aturan: "Sparepart" });
    const hasil = await jalankanAgen({ jenis: "foto", path: "u/1.jpg" }, repo, llmTiruan(alurFoto(simpan(["tv"]))));
    expect(hasil.keputusan).toBe("yakin");
    expect(tersimpan[0]).toMatchObject({ job_id: "tv", menunggu_konfirmasi: false, pertanyaan: null, receipt_id: "r1" });
    expect(hasil.pesan).toContain("Tercatat otomatis");
  });

  it("model mencoba menyimpan dengan dua kandidat → diubah jadi pertanyaan", async () => {
    const { repo, tersimpan } = repoTiruan({ aturan: "Sparepart" });
    const hasil = await jalankanAgen({ jenis: "foto", path: "u/1.jpg" }, repo, llmTiruan(alurFoto(simpan(["tv", "kulkas"]))));
    expect(hasil.keputusan).toBe("ragu");
    expect(tersimpan[0].pertanyaan?.jenis).toBe("pekerjaan");
  });

  it("angka dari struk, bukan dari argumen model", async () => {
    const { repo, tersimpan } = repoTiruan({ aturan: "Sparepart" });
    await jalankanAgen({ jenis: "foto", path: "u/1.jpg" }, repo, llmTiruan(alurFoto(simpan(["tv"], { total: 1 }))));
    expect(tersimpan[0].total).toBe(85000);
  });

  it("struk ganda → berisiko, pertanyaan Tetap simpan / Batalkan", async () => {
    const { repo, tersimpan } = repoTiruan({ aturan: "Sparepart", duplikat: true });
    const hasil = await jalankanAgen({ jenis: "foto", path: "u/1.jpg" }, repo, llmTiruan(alurFoto(simpan(["tv"]))));
    expect(hasil.keputusan).toBe("berisiko");
    expect(tersimpan[0].pertanyaan).toMatchObject({
      jenis: "duplikat",
      pertanyaan: "Struk ini mirip dengan yang sudah dicatat (Rp85.000, Toko Jaya Elektronik). Tetap simpan?",
    });
  });

  it("total tidak cocok → Perlu Dicek", async () => {
    const { repo, tersimpan } = repoTiruan({ aturan: "Sparepart" });
    await jalankanAgen({ jenis: "foto", path: "u/1.jpg" }, repo, llmTiruan(alurFoto(simpan(["tv"])), { ...STRUK, total_amount: 90000 }));
    expect(tersimpan[0]).toMatchObject({ status: "perlu_dicek", menunggu_konfirmasi: true });
  });

  it("foto tidak terbaca → FOTO_TIDAK_TERBACA", async () => {
    const { repo } = repoTiruan();
    await expect(
      jalankanAgen({ jenis: "foto", path: "u/1.jpg" }, repo, llmTiruan(alurFoto(simpan([])), { ...STRUK, terbaca: false })),
    ).rejects.toMatchObject({ kode: "FOTO_TIDAK_TERBACA" });
  });

  it("model berhenti tanpa menyimpan → struk tetap jadi pertanyaan", async () => {
    const { repo, tersimpan } = repoTiruan();
    const hasil = await jalankanAgen({ jenis: "foto", path: "u/1.jpg" }, repo, llmTiruan([[{ name: "baca_struk", args: {} }]]));
    expect(hasil.keputusan).toBe("ragu");
    expect(tersimpan).toHaveLength(1);
  });

  it("chat menyebut pekerjaan → yakin tanpa aturan toko", async () => {
    const { repo, tersimpan } = repoTiruan();
    const hasil = await jalankanAgen(
      { jenis: "chat", teks: "Tadi beli kapasitor 15 ribu buat kulkas Pak Budi" },
      repo,
      llmTiruan([
        [{ name: "cari_pekerjaan_aktif", args: {} }],
        [{ name: "simpan_transaksi", args: { total: 15000, kategori: "Sparepart", nama_item: "Kapasitor", kandidat_job_ids: ["kulkas"], alasan: "disebut langsung" } }],
      ]),
      new Date("2026-12-12T03:00:00Z"),
    );
    expect(hasil.keputusan).toBe("yakin");
    expect(tersimpan[0]).toMatchObject({ total: 15000, job_id: "kulkas", toko: null, tipe: "keluar", input_method: "chat", tanggal: "2026-12-12" });
  });

  it("ambil pribadi lewat chat → yakin, tanpa pekerjaan, dengan jejak agen", async () => {
    const { repo, tersimpan } = repoTiruan();
    const hasil = await jalankanAgen(
      { jenis: "chat", teks: "ambil 50 ribu buat makan" },
      repo,
      llmTiruan([
        [{ name: "cari_pekerjaan_aktif", args: {} }],
        [{ name: "simpan_transaksi", args: { total: 50000, kategori: "Ambil Pribadi", kandidat_job_ids: [], alasan: "untuk makan" } }],
      ]),
      new Date("2026-12-15T03:00:00Z"),
    );
    expect(hasil.keputusan).toBe("yakin");
    expect(hasil.pesan).toContain("sebagai uang pribadi");
    expect(tersimpan[0]).toMatchObject({ total: 50000, kategori: "Ambil Pribadi", job_id: null, menunggu_konfirmasi: false, pertanyaan: null });
    expect(tersimpan[0].langkah.map((l) => l.aksi)).toContain("Dicatat sebagai uang pribadi, tidak dikaitkan ke pekerjaan");
  });

  it("model mengaitkan ambil pribadi ke pekerjaan → tetap tanpa pekerjaan", async () => {
    const { repo, tersimpan } = repoTiruan();
    await jalankanAgen(
      { jenis: "chat", teks: "ambil 50 ribu buat makan" },
      repo,
      llmTiruan([[{ name: "simpan_transaksi", args: { total: 50000, kategori: "Ambil Pribadi", kandidat_job_ids: ["kulkas"], alasan: "" } }]]),
    );
    expect(tersimpan[0]).toMatchObject({ job_id: null, menunggu_konfirmasi: false });
  });

  it("ambil pribadi 1,5 juta → berisiko, minta konfirmasi", async () => {
    const { repo, tersimpan } = repoTiruan();
    const hasil = await jalankanAgen(
      { jenis: "chat", teks: "ambil 1,5 juta buat bayar kontrakan" },
      repo,
      llmTiruan([[{ name: "simpan_transaksi", args: { total: 1500000, kategori: "Ambil Pribadi", kandidat_job_ids: [], alasan: "" } }]]),
    );
    expect(hasil.keputusan).toBe("berisiko");
    expect(tersimpan[0]).toMatchObject({ job_id: null, menunggu_konfirmasi: true });
    expect(tersimpan[0].pertanyaan?.pilihan.map((p) => p.nilai)).toEqual(["simpan", "batal"]);
  });

  it("id pekerjaan karangan model diabaikan", async () => {
    const { repo, tersimpan } = repoTiruan();
    await jalankanAgen(
      { jenis: "chat", teks: "beli solder 50 ribu" },
      repo,
      llmTiruan([[{ name: "simpan_transaksi", args: { total: 50000, kategori: "Alat Kerja", kandidat_job_ids: ["palsu"], alasan: "" } }]]),
    );
    expect(tersimpan[0]).toMatchObject({ job_id: null, menunggu_konfirmasi: true });
  });

  it("model tidak memanggil tool sama sekali pada chat → AGEN_GAGAL", async () => {
    const { repo } = repoTiruan();
    await expect(jalankanAgen({ jenis: "chat", teks: "halo" }, repo, llmTiruan([]))).rejects.toBeInstanceOf(AgenError);
  });
});
