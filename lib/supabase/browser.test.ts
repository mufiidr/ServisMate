import { beforeEach, expect, it, vi } from "vitest";

// Klien aslinya singleton; tiap test butuh klien sendiri.
vi.mock("@supabase/ssr", async (asli) => {
  const ssr = await asli<typeof import("@supabase/ssr")>();
  return { ...ssr, createBrowserClient: (u: string, k: string, o: object) => ssr.createBrowserClient(u, k, { ...o, isSingleton: false } as never) };
});

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const NAMA = "sb-servismate-auth-token";
const sesi = (exp: number) => ({
  access_token: `${b64({ alg: "HS256" })}.${b64({ sub: "u1", exp })}.x`,
  refresh_token: "r1", token_type: "bearer", expires_in: 3600, expires_at: exp, user: { id: "u1" },
});
const toples = new Map<string, string>();

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://contoh.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "kunci-uji");
  toples.clear();
  toples.set(NAMA, `base64-${b64(sesi(1))}`); // token sudah kedaluwarsa
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("document", {
    get cookie() {
      return [...toples].map(([n, v]) => `${n}=${v}`).join("; ");
    },
    set cookie(c: string) {
      const [, n, v] = c.match(/^([^=]+)=([^;]*)/)!;
      if (/Max-Age=0/i.test(c)) toples.delete(n);
      else toples.set(n, v);
    },
  });
});

it("429 saat menyegarkan token tidak menghapus sesi", async () => {
  const awal = toples.get(NAMA);
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ code: "over_request_rate_limit" }, { status: 429 })));
  const { supabaseBrowser } = await import("./browser");
  expect((await supabaseBrowser().auth.getUser()).data.user).toBeNull();
  expect(fetch).toHaveBeenCalled();
  expect(toples.get(NAMA)).toBe(awal);
});

it("token yang berhasil disegarkan tetap disimpan", async () => {
  const awal = toples.get(NAMA);
  const baru = sesi(Math.floor(Date.now() / 1000) + 3600);
  vi.stubGlobal("fetch", vi.fn(async (u: unknown) => Response.json(String(u).includes("/token") ? baru : { id: "u1" })));
  const { supabaseBrowser } = await import("./browser");
  expect((await supabaseBrowser().auth.getUser()).data.user?.id).toBe("u1");
  expect([...toples.values()].join("")).not.toBe(awal);
  expect(toples.size).toBeGreaterThan(0);
});
