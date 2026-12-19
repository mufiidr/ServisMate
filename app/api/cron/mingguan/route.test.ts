import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { GET } = await import("./route");
const { createMockSupabaseServer } = await import("@/lib/supabase/mock");

const g = globalThis as typeof globalThis & { __servismateMockDb?: unknown };
const panggil = (token?: string) =>
  GET(new Request("http://localhost/api/cron/mingguan", token ? { headers: { authorization: `Bearer ${token}` } } : {}));

async function isiTransaksi(user: string, total: number, tanggal = "2026-12-16") {
  await createMockSupabaseServer(user)
    .from("transactions")
    .insert({ tanggal, total, tipe: "masuk", kategori: "Ongkos Servis", job_id: null, menunggu_konfirmasi: false });
}
const semuaRingkasan = async () =>
  ((await createMockSupabaseServer(null).from("weekly_summaries").select("*")).data ?? []) as {
    user_id: string;
    pendapatan: number;
  }[];

describe("GET /api/cron/mingguan", () => {
  beforeEach(() => {
    g.__servismateMockDb = undefined;
    vi.useFakeTimers({ now: new Date("2026-12-20T18:00:00Z") }); // Senin 21 Des 01.00 WIB
    vi.stubEnv("CRON_SECRET", "rahasia");
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("503 tanpa menulis apa pun bila CRON_SECRET kosong", async () => {
    vi.stubEnv("CRON_SECRET", "");
    await isiTransaksi("A", 500_000);
    const res = await panggil("rahasia");
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "CRON_SECRET belum diisi." });
    expect(await semuaRingkasan()).toHaveLength(0);
  });

  it("401 untuk token salah", async () => {
    await isiTransaksi("A", 500_000);
    const res = await panggil("salah");
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Tidak diizinkan." });
    expect(await semuaRingkasan()).toHaveLength(0);
  });

  it("500 tanpa menulis apa pun bila Supabase aktif tetapi kunci service role kosong", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://contoh.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "kunci-publik-uji");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const res = await panggil("rahasia");
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ ok: false, error: "SUPABASE_SERVICE_ROLE_KEY belum diisi." });
  });

  it("menyusun ringkasan per pengguna, dan jalan ulang tetap satu baris", async () => {
    await isiTransaksi("A", 500_000);
    await isiTransaksi("B", 200_000);
    const res = await panggil("rahasia");
    expect(await res.json()).toEqual({ ok: true, minggu_mulai: "2026-12-14", jumlah_pengguna: 2 });

    await isiTransaksi("A", 85_000, "2026-12-19");
    await panggil("rahasia");
    const baris = await semuaRingkasan();
    expect(baris).toHaveLength(2);
    expect(baris.find((b) => b.user_id === "A")?.pendapatan).toBe(585_000);
    expect(baris.find((b) => b.user_id === "B")?.pendapatan).toBe(200_000);
  });
});
