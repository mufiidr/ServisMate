import { describe, expect, it } from "vitest";
import { fotoPenuh, kirimSemua, unggahanDiterima, type Catatan } from "./antrean";

const catatan = (id: string, gagal = false): Catatan => ({ id, teks: `beli ${id}`, dibuat: "2026-12-24T01:00:00.000Z", pemilik: "u", gagal });
const jawab = (status: number, isi: unknown = {}) => () => new Response(JSON.stringify(isi), { status });
const berhasil = jawab(200, { ok: true });

/** Antrean di memori; `jawaban` dipakai berurutan untuk setiap kiriman. */
async function jalankan(isi: Catatan[], jawaban: (() => Response)[]) {
  let antrean = [...isi];
  const dikirim: string[] = [];
  const terkirim = await kirimSemua({
    daftar: async () => antrean,
    kirim: async (c) => {
      dikirim.push(c.id);
      return jawaban[dikirim.length - 1]();
    },
    hapus: async (id) => void (antrean = antrean.filter((c) => c.id !== id)),
    tandaiGagal: async (c, alasan) => void (antrean = antrean.map((x) => (x.id === c.id ? { ...x, gagal: true, alasan } : x))),
  });
  return { terkirim, dikirim, sisa: antrean.map((c) => `${c.id}${c.gagal ? ":gagal" : ""}`), alasan: antrean.map((c) => c.alasan).filter(Boolean) };
}

describe("kirimSemua", () => {
  it("mengirim berurutan lalu mengosongkan antrean", async () => {
    expect(await jalankan([catatan("a"), catatan("b")], [berhasil, berhasil])).toMatchObject({ terkirim: 2, dikirim: ["a", "b"], sisa: [] });
  });

  it.each([
    ["400", jawab(400, { kode: "VALIDASI" })],
    ["422 tidak dipahami", jawab(422, { kode: "AGEN_GAGAL" })],
  ])("%s: ditandai, catatan berikutnya tetap dikirim", async (_, r) => {
    expect(await jalankan([catatan("a"), catatan("b")], [r, berhasil])).toMatchObject({ terkirim: 1, dikirim: ["a", "b"], sisa: ["a:gagal"] });
  });

  it.each([
    ["sesi habis", jawab(401, { kode: "SESI" })],
    ["akun berbeda", jawab(409, { kode: "AKUN_LAIN" })],
    ["server error", jawab(500, { kode: "AGEN_GAGAL" })],
    ["halaman HTML", () => new Response("<html>", { status: 200 })],
    ["putus", () => { throw new TypeError("Failed to fetch"); }],
  ])("%s: berhenti dan semua tetap menunggu", async (_, r) => {
    expect(await jalankan([catatan("a"), catatan("b"), catatan("c")], [r])).toMatchObject({ terkirim: 0, dikirim: ["a"], sisa: ["a", "b", "c"] });
  });

  it.each([
    ["sibuk", jawab(503, { kode: "AI_SIBUK" })],
    ["lambat", jawab(422, { kode: "AI_LAMBAT" })],
    ["belum aktif", jawab(501, { kode: "AI_BELUM_AKTIF" })],
    ["melewati batas waktu server", () => new Response("<html>504", { status: 504 })],
    ["putus", () => { throw new TypeError("Failed to fetch"); }],
  ])("AI %s: struk dan teks menunggu, data lain tetap dikirim", async (_, r) => {
    const antrean: Catatan[] = [{ ...catatan("foto"), jenis: "struk" }, catatan("teks-lama"), { ...catatan("teks"), jenis: "teks" }, { ...catatan("bayar"), jenis: "pembayaran" }];
    expect(await jalankan(antrean, [r, berhasil])).toMatchObject({ terkirim: 1, dikirim: ["foto", "bayar"], sisa: ["foto", "teks-lama", "teks"] });
  });

  it("internet mati: berhenti di data pertama yang tidak butuh AI", async () => {
    const putus = () => { throw new TypeError("Failed to fetch"); };
    const antrean: Catatan[] = [{ ...catatan("foto"), jenis: "struk" }, { ...catatan("bayar"), jenis: "pembayaran" }, { ...catatan("stok"), jenis: "stok" }];
    expect(await jalankan(antrean, [putus, putus])).toMatchObject({ terkirim: 0, dikirim: ["foto", "bayar"], sisa: ["foto", "bayar", "stok"] });
  });

  it("ditolak aturan: alasannya disimpan, baris lama dan baru tetap berurutan", async () => {
    const pesan = "Pembayaran melebihi sisa tagihan Rp20.000";
    const antrean: Catatan[] = [{ ...catatan("kerja"), jenis: "pekerjaan" }, { ...catatan("bayar"), jenis: "pembayaran" }, catatan("lama")];
    const r = await jalankan(antrean, [berhasil, jawab(422, { kode: "DITOLAK", pesan }), berhasil]);
    expect(r).toEqual({ terkirim: 2, dikirim: ["kerja", "bayar", "lama"], sisa: ["bayar:gagal"], alasan: [pesan] });
  });

  it("catatan yang sudah ditandai gagal dilewati", async () => {
    expect(await jalankan([catatan("a", true), catatan("b")], [berhasil])).toMatchObject({ terkirim: 1, dikirim: ["b"], sisa: ["a:gagal"] });
  });
});

describe("foto di antrean", () => {
  it("menerima foto kedua puluh, menolak yang kedua puluh satu", () => {
    const foto = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `${i}`, foto: new Blob() }));
    expect(fotoPenuh(foto(19), "baru")).toBe(false);
    expect(fotoPenuh([...foto(19), { id: "tanpa-foto" }], "baru")).toBe(false);
    expect(fotoPenuh(foto(20), "baru")).toBe(true);
  });

  it("unggahan yang sudah ada dianggap berhasil, berkas ditolak false, lainnya dicoba lagi", () => {
    const galat = (statusCode?: string, message = "x") => ({ message, statusCode });
    expect(unggahanDiterima(null)).toBe(true);
    expect(unggahanDiterima(galat("409"))).toBe(true);
    expect(unggahanDiterima(galat("413"))).toBe(false);
    expect(() => unggahanDiterima(galat("403"))).toThrow();
    expect(() => unggahanDiterima(galat("400", "jwt expired"))).toThrow();
    expect(() => unggahanDiterima(galat("500"))).toThrow();
    expect(() => unggahanDiterima(galat(undefined, "Failed to fetch"))).toThrow(TypeError);
  });
});
