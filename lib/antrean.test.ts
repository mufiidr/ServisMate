import { describe, expect, it } from "vitest";
import { kirimSemua, type Catatan } from "./antrean";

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
    tandaiGagal: async (c) => void (antrean = antrean.map((x) => (x.id === c.id ? { ...x, gagal: true } : x))),
  });
  return { terkirim, dikirim, sisa: antrean.map((c) => `${c.id}${c.gagal ? ":gagal" : ""}`) };
}

describe("kirimSemua", () => {
  it("mengirim berurutan lalu mengosongkan antrean", async () => {
    expect(await jalankan([catatan("a"), catatan("b")], [berhasil, berhasil])).toEqual({ terkirim: 2, dikirim: ["a", "b"], sisa: [] });
  });

  it.each([
    ["400", jawab(400, { kode: "VALIDASI" })],
    ["422 tidak dipahami", jawab(422, { kode: "AGEN_GAGAL" })],
  ])("%s: ditandai, catatan berikutnya tetap dikirim", async (_, r) => {
    expect(await jalankan([catatan("a"), catatan("b")], [r, berhasil])).toEqual({ terkirim: 1, dikirim: ["a", "b"], sisa: ["a:gagal"] });
  });

  it.each([
    ["AI sibuk", jawab(503, { kode: "AI_SIBUK" })],
    ["AI lambat", jawab(422, { kode: "AI_LAMBAT" })],
    ["sesi habis", jawab(401, { kode: "SESI" })],
    ["akun berbeda", jawab(409, { kode: "AKUN_LAIN" })],
    ["server error", jawab(500, { kode: "AGEN_GAGAL" })],
    ["halaman HTML", () => new Response("<html>", { status: 200 })],
    ["putus", () => { throw new TypeError("Failed to fetch"); }],
  ])("%s: berhenti dan semua tetap menunggu", async (_, r) => {
    expect(await jalankan([catatan("a"), catatan("b"), catatan("c")], [r])).toEqual({ terkirim: 0, dikirim: ["a"], sisa: ["a", "b", "c"] });
  });

  it("catatan yang sudah ditandai gagal dilewati", async () => {
    expect(await jalankan([catatan("a", true), catatan("b")], [berhasil])).toEqual({ terkirim: 1, dikirim: ["b"], sisa: ["a:gagal"] });
  });
});
