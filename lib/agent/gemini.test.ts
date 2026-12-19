import { ApiError } from "@google/genai";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { cobaBerurutan, denganBatasWaktu, PESAN_KUNCI_SALAH } = await import("./gemini");

describe("denganBatasWaktu", () => {
  it("meneruskan hasil yang selesai tepat waktu", async () => {
    await expect(denganBatasWaktu(Promise.resolve([1]), 50, "stok")).resolves.toEqual([1]);
  });

  it("menolak janji yang menggantung setelah batas", async () => {
    const menggantung = new Promise<never>(() => {});
    await expect(denganBatasWaktu(menggantung, 20, "pekerjaan")).rejects.toThrow("pekerjaan melewati 20 ms");
  });
});

const galat = (status: number, message: string) => new ApiError({ status, message });

describe("cobaBerurutan", () => {
  it("model pertama sibuk → model kedua dipakai", async () => {
    const dicoba: string[] = [];
    const hasil = await cobaBerurutan(["a", "b"], Date.now() + 25_000, async (m) => {
      dicoba.push(m);
      if (m === "a") throw galat(429, "RESOURCE_EXHAUSTED");
      return "jawaban b";
    });
    expect(hasil).toBe("jawaban b");
    expect(dicoba).toEqual(["a", "b"]);
  });

  it("sisa waktu kurang dari 3 detik → AI_LAMBAT tanpa memanggil model", async () => {
    const coba = vi.fn();
    await expect(cobaBerurutan(["a"], 1_000 + 2_000, coba, () => 1_000)).rejects.toMatchObject({ kode: "AI_LAMBAT" });
    expect(coba).not.toHaveBeenCalled();
  });

  it("model pertama habis waktu dan jatah tinggal sedikit → AI_LAMBAT", async () => {
    let jam = 0;
    const err = cobaBerurutan(["a", "b"], 25_000, async () => {
      jam = 24_000;
      throw new Error("timed out menunggu potongan pertama");
    }, () => jam);
    await expect(err).rejects.toMatchObject({ kode: "AI_LAMBAT" });
  });

  it("semua model kuota habis → AI_SIBUK", async () => {
    await expect(cobaBerurutan(["a", "b"], Date.now() + 25_000, async () => { throw galat(429, "RESOURCE_EXHAUSTED"); })).rejects.toMatchObject({ kode: "AI_SIBUK" });
  });

  it("API key salah tidak mencoba model berikutnya", async () => {
    const coba = vi.fn(async () => { throw galat(400, "API key not valid"); });
    await expect(cobaBerurutan(["a", "b"], Date.now() + 25_000, coba)).rejects.toMatchObject({ kode: "AI_BELUM_AKTIF", message: PESAN_KUNCI_SALAH });
    expect(coba).toHaveBeenCalledTimes(1);
  });

  it("error bukan sibuk diteruskan apa adanya", async () => {
    await expect(cobaBerurutan(["a", "b"], Date.now() + 25_000, async () => { throw new TypeError("bug"); })).rejects.toThrow("bug");
  });
});
