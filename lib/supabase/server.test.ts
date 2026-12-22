import { beforeEach, describe, expect, it, vi } from "vitest";

const getClaims = vi.fn();
const toples = new Map<string, string>();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ io: async () => {} }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (n: string) => (toples.has(n) ? { value: toples.get(n) } : undefined), getAll: () => [] }),
}));
vi.mock("next/navigation", () => ({
  redirect: (ke: string) => {
    throw new Error(`redirect:${ke}`);
  },
}));
vi.mock("@supabase/ssr", () => ({ createServerClient: () => ({ auth: { getClaims } }) }));

const muat = async () => (await import("./server")).denganPengguna();

beforeEach(() => {
  vi.resetModules();
  toples.clear();
  delete (globalThis as Record<string, unknown>).__servismateSupabaseGagal;
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://contoh.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "kunci-uji");
  vi.stubEnv("SUPABASE_URL_INTERNAL", "");
});

describe("denganPengguna", () => {
  it("memakai pengguna dari sesi", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } }, error: null });
    expect((await muat()).userId).toBe("u1");
  });

  it("tanpa sesi mengarah ke layar masuk", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });
    await expect(muat()).rejects.toThrow("redirect:/masuk");
  });

  it("gangguan: bukan layar masuk, penulisan ditolak, dan tidak ada id bersama", async () => {
    getClaims.mockRejectedValue(new Error("fetch failed"));
    const a = await muat();
    const b = await muat();
    expect(a.userId).not.toBe(b.userId);
    for (const { supabase } of [a, b]) {
      expect((await supabase.from("jobs").insert({ pelanggan: "Rahasia" }).select("id").single()).error).toBeTruthy();
      expect((await supabase.from("jobs").select("*")).data).toEqual([]);
    }
  });

  it("mode lokal tanpa cookie mengarah ke layar masuk", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    await expect(muat()).rejects.toThrow("redirect:/masuk");
  });
});
