import { beforeEach, describe, expect, it, vi } from "vitest";
import { angkaLaporan, barisCsv } from "./domain/laporan";
import { ringkasMetode } from "./domain/uang";
import { createMockSupabaseServer, klienGangguan } from "./supabase/mock";

vi.mock("server-only", () => ({}));
const denganPengguna = vi.fn();
vi.mock("./supabase/server", () => ({ denganPengguna, supabaseServer: vi.fn() }));
vi.mock("./supabase/admin", () => ({ PESAN_KUNCI_ADMIN_KOSONG: "", supabaseAdmin: () => createMockSupabaseServer(null) }));

const { pemakaianStok, satuPekerjaan, semuaPekerjaan, semuaStok, transaksi, transaksiRingkas } = await import("./data");

const isi = (jumlah: number, user_id = "A", tanggal = "2026-12-15") =>
  createMockSupabaseServer(user_id)
    .from("transactions")
    .insert(Array.from({ length: jumlah }, () => ({ tanggal, tipe: "masuk", total: 10_000, kategori: "Ongkos Servis", menunggu_konfirmasi: false })));

beforeEach(() => {
  (globalThis as Record<string, unknown>).__servismateMockDb = undefined;
  denganPengguna.mockResolvedValue({ supabase: createMockSupabaseServer("A"), userId: "A" });
});

describe("membaca semua catatan", () => {
  it("melewati batas 1.000 baris Supabase tanpa baris terlewat atau ganda", async () => {
    await isi(2_000);
    await isi(1);
    await isi(5, "B");
    expect(await transaksiRingkas()).toHaveLength(2_001);
    expect(new Set((await transaksi()).map((t) => t.id)).size).toBe(2_001);
    expect(await transaksi({ batas: 200 })).toHaveLength(200);
    await createMockSupabaseServer("A").from("stock_usages").insert(Array.from({ length: 1_200 }, () => ({ job_id: "j", nama_item: "IC", qty: 1, harga_beli: 1 })));
    expect(await pemakaianStok()).toHaveLength(1_200);
    expect(await pemakaianStok("lain")).toHaveLength(0);
  });

  it("laporan, kartu metode, dan CSV sama-sama menghitung lebih dari 200 transaksi", async () => {
    await isi(250);
    const semua = await transaksi();
    const angka = angkaLaporan([], semua, "2026-12");
    expect(angka.bulan.pemasukan).toBe(2_500_000);
    expect(ringkasMetode(semua, "2026-12").tunai).toBe(2_500_000);
    expect(angka).toMatchObject({ jumlahBulan: 250, jumlahSemua: 250, totalKeluar: 0 });
    expect(barisCsv(semua)).toHaveLength(250);
    expect(barisCsv(semua)[0]).toEqual(["2026-12-15", "Pemasukan", "Ongkos Servis", "-", "-", "-", 10_000, "Sudah Dicek"]);
  });

  it("ringkasan mingguan menghitung semua transaksi semua pengguna", async () => {
    vi.stubEnv("CRON_SECRET", "uji");
    vi.useFakeTimers({ now: new Date("2026-12-21T03:00:00Z"), toFake: ["Date"] });
    await isi(900, "A", "2026-12-16");
    await isi(600, "B", "2026-12-16");
    const { GET } = await import("@/app/api/cron/mingguan/route");
    expect((await GET(new Request("http://x", { headers: { authorization: "Bearer uji" } }))).status).toBe(200);
    const { data } = await createMockSupabaseServer(null).from("weekly_summaries").select("user_id, pendapatan").order("user_id");
    expect(data).toEqual([{ user_id: "A", pendapatan: 9_000_000 }, { user_id: "B", pendapatan: 6_000_000 }]);
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });
});

it("gangguan: membaca gagal, bukan mengembalikan data kosong", async () => {
  denganPengguna.mockResolvedValue({ supabase: klienGangguan(), userId: "x", gangguan: true });
  await expect(semuaPekerjaan()).rejects.toThrow("gangguan");
  await expect(satuPekerjaan("x")).rejects.toThrow("gangguan");
});

it("satu tabel gagal dibaca: gagal, kecuali tabelnya memang belum ada", async () => {
  const klien = (code: string) => {
    const q: Record<string, unknown> = { then: (ok: (v: unknown) => void) => ok({ data: null, error: { message: "x", code } }) };
    for (const m of ["select", "order", "range", "eq"]) q[m] = () => q;
    return { supabase: { from: () => q }, userId: "A" };
  };
  denganPengguna.mockResolvedValue(klien("57014"));
  await expect(semuaStok()).rejects.toThrow("x");
  await expect(pemakaianStok()).rejects.toThrow("x");
  denganPengguna.mockResolvedValue(klien("PGRST205"));
  expect(await semuaStok()).toEqual([]);
  expect(await pemakaianStok()).toEqual([]);
});
