import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMockSupabaseServer } from "./supabase/mock";

const USER = "11111111-1111-4111-8111-111111111111";
let tabelGagal: { nama: string; code: string } | null = null;

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({ redirect: () => {} }));
vi.mock("@/lib/supabase/server", () => ({
  denganPengguna: async () => {
    const db = createMockSupabaseServer(USER);
    const from = (nama: string) => {
      const q = db.from(nama as never);
      if (tabelGagal?.nama !== nama) return q;
      const galat = { data: null, error: { message: "gagal", code: tabelGagal.code } };
      return Object.assign(q, { delete: () => ({ eq: async () => galat }) });
    };
    return { supabase: { from }, userId: USER };
  },
}));
const { majukanStatus, resetDanIsiDataContoh } = await import("@/app/actions");

const db = () => createMockSupabaseServer(USER);
const isi = async (tabel: string) => ((await db().from(tabel as never).select("*")) as unknown as { data: Record<string, unknown>[] }).data;

beforeEach(async () => {
  tabelGagal = null;
  for (const t of ["transactions", "jobs"]) await db().from(t as never).delete().eq("user_id", USER);
});

async function pekerjaan(tarif: number, dp = 0): Promise<string> {
  const { data } = (await db().from("jobs" as never).insert({ pelanggan: "Andi", perangkat: "HP", status: "selesai", tarif_jasa: tarif }).select("id").single()) as unknown as { data: { id: string } };
  if (dp) await db().from("transactions" as never).insert({ total: dp, tipe: "masuk", kategori: "Ongkos Servis", job_id: data.id });
  return data.id;
}

describe("majukanStatus ke Lunas", () => {
  it("mencatat sisa tagihan dengan metode pilihan", async () => {
    const id = await pekerjaan(270000, 100000);
    expect((await majukanStatus(id, "qris"))?.ok).toBe(true);
    expect((await isi("transactions")).filter((t) => t.metode === "qris")).toMatchObject([{ total: 170000, job_id: id, tipe: "masuk" }]);
  });

  it("menolak tanpa metode atau metode asing, status tidak berubah", async () => {
    const id = await pekerjaan(100000);
    expect(await majukanStatus(id)).toEqual({ ok: false, pesan: "Pilih metode bayar" });
    expect((await majukanStatus(id, "emas" as never))?.ok).toBe(false);
    expect((await isi("jobs"))[0].status).toBe("selesai");
    expect(await isi("transactions")).toHaveLength(0);
  });

  it("tanpa sisa tagihan: lunas tanpa metode dan tanpa pemasukan baru", async () => {
    const id = await pekerjaan(100000, 100000);
    expect((await majukanStatus(id))?.ok).toBe(true);
    expect(await isi("transactions")).toHaveLength(1);
  });

  it("klik ganda hanya mencatat satu pemasukan", async () => {
    const id = await pekerjaan(100000);
    await Promise.all([majukanStatus(id, "tunai"), majukanStatus(id, "tunai")]);
    expect(await isi("transactions")).toHaveLength(1);
  });
});

describe("resetDanIsiDataContoh", () => {
  it("mengganti data lama dengan data contoh", async () => {
    const id = await pekerjaan(1);
    expect((await resetDanIsiDataContoh())?.ok).toBe(true);
    const jobs = await isi("jobs");
    expect(jobs.length).toBeGreaterThan(0);
    expect(jobs.some((j) => j.id === id)).toBe(false);
  });

  it("berhenti dan tidak menambah data contoh bila penghapusan gagal", async () => {
    await pekerjaan(1);
    tabelGagal = { nama: "jobs", code: "500" };
    expect(await resetDanIsiDataContoh()).toEqual({
      ok: false, pesan: "Gagal mengisi ulang data contoh. Sebagian data mungkin sudah terhapus. Coba lagi.",
    });
    expect(await isi("jobs")).toHaveLength(1);
  });

  it("tabel yang belum dimigrasi tidak menggagalkan isi ulang", async () => {
    tabelGagal = { nama: "stock_usages", code: "PGRST205" };
    expect((await resetDanIsiDataContoh())?.ok).toBe(true);
  });
});
