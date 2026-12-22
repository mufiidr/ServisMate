import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getClaims = vi.fn();
const signInAnonymously = vi.fn();
let tulisCookie: (list: { name: string; value: string; options: object }[], headers: object) => void = () => {};
vi.mock("@supabase/ssr", () => ({
  createServerClient: (_: string, __: string, opsi: { cookies: { setAll: typeof tulisCookie } }) => {
    tulisCookie = opsi.cookies.setAll;
    return { auth: { getClaims, signInAnonymously } };
  },
}));

const SESI = "sb-servismate-auth-token=x";
const LOKAL = "servismate-local-uid=11111111-1111-4111-8111-111111111111";

/** Modul dimuat ulang agar penanda gangguan dan env tiap test terpisah. */
async function buka(jalur: string, opsi: { cookie?: string; dest?: string; method?: string } = {}) {
  const { proxy } = await import("./proxy");
  const headers: Record<string, string> = { "sec-fetch-dest": opsi.dest ?? "document" };
  if (opsi.cookie) headers.cookie = opsi.cookie;
  const res = await proxy(new NextRequest(`https://app.test${jalur}`, { headers, method: opsi.method }));
  return { res, ke: res.headers.get("location")?.replace("https://app.test", "") ?? null, status: res.status };
}

beforeEach(() => {
  vi.resetModules();
  vi.useRealTimers();
  delete (globalThis as Record<string, unknown>).__servismateSupabaseGagal;
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://contoh.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "kunci-uji");
  vi.stubEnv("SUPABASE_URL_INTERNAL", "");
  getClaims.mockReset().mockResolvedValue({ data: null, error: null });
  signInAnonymously.mockReset();
});

describe("tanpa sesi", () => {
  it.each(["/", "/pekerjaan", "/akun?email=ok"])("%s diarahkan ke layar masuk tanpa membuat tamu", async (jalur) => {
    expect((await buka(jalur)).ke).toBe("/masuk");
    expect(signInAnonymously).not.toHaveBeenCalled();
  });

  it("layar masuk dan tautan konfirmasi dilewatkan", async () => {
    expect((await buka("/masuk")).ke).toBeNull();
    expect((await buka("/auth/konfirmasi?code=x")).ke).toBeNull();
  });

  it("hasil konfirmasi yang gagal diteruskan ke layar masuk", async () => {
    expect((await buka("/akun?email=gagal")).ke).toBe("/masuk?email=gagal");
  });

  it("API menjawab 401", async () => {
    const { res, status } = await buka("/api/chatbot", { dest: "empty", method: "POST" });
    expect(status).toBe(401);
    expect(await res.json()).toMatchObject({ ok: false, error: "Sesi habis. Muat ulang halaman.", pesan: "Sesi habis. Muat ulang halaman." });
  });

  it("token penyegar ditolak dianggap tanpa sesi", async () => {
    getClaims.mockResolvedValue({ data: null, error: { status: 400 } });
    expect((await buka("/", { cookie: SESI })).ke).toBe("/masuk");
  });
});

describe("dengan sesi", () => {
  beforeEach(() => getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } }, error: null }));

  it("halaman dibuka langsung, /masuk ke Beranda", async () => {
    expect((await buka("/pekerjaan", { cookie: SESI })).ke).toBeNull();
    expect((await buka("/masuk", { cookie: SESI })).ke).toBe("/");
  });

  it("sisa cookie cadangan lokal dihapus", async () => {
    const { res } = await buka("/", { cookie: `${SESI}; ${LOKAL}` });
    expect(res.cookies.get("servismate-local-uid")?.value).toBe("");
  });
});

describe("Supabase gangguan", () => {
  it.each([[{ status: 0 }], [{ status: 503 }], [{ status: 429 }], [{}]])("pengguna bersesi tidak dikeluarkan (%o)", async (error) => {
    getClaims.mockResolvedValue({ data: null, error });
    const { res, ke } = await buka("/", { cookie: SESI });
    expect(ke).toBeNull();
    expect(res.cookies.get("sb-servismate-auth-token")).toBeUndefined();
  });

  it.each(["document", "empty"])("cookie yang dihapus auth-js pada 429 tidak sampai ke browser (%s)", async (dest) => {
    getClaims.mockImplementation(async () => {
      tulisCookie([{ name: "sb-servismate-auth-token", value: "", options: { maxAge: 0 } }], {});
      return { data: null, error: { status: 429 } };
    });
    const { res, ke } = await buka("/pekerjaan", { cookie: SESI, dest });
    expect(ke).toBeNull();
    expect(res.headers.get("set-cookie")).toBeNull();
    expect(res.headers.get("x-middleware-request-cookie")).toBe(SESI);
  });

  it("perangkat baru tetap ke layar masuk, dan Supabase dicoba lagi setelah jeda", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    getClaims.mockRejectedValueOnce(new Error("fetch failed"));
    await buka("/", { cookie: SESI });
    expect((await buka("/")).ke).toBe("/masuk");
    expect(getClaims).toHaveBeenCalledTimes(1);
    vi.setSystemTime(Date.now() + 31_000);
    getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } }, error: null });
    expect((await buka("/masuk", { cookie: SESI })).ke).toBe("/");
  });
});

describe("mode lokal", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", ""));

  it("memakai gerbang yang sama dengan cookie lokal", async () => {
    expect((await buka("/")).ke).toBe("/masuk");
    expect((await buka("/", { cookie: LOKAL })).ke).toBeNull();
    expect((await buka("/masuk", { cookie: LOKAL })).ke).toBe("/");
    expect((await buka("/api/agen", { dest: "empty", method: "POST" })).status).toBe(401);
  });
});
