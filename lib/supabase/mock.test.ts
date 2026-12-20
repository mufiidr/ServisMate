import { beforeEach, describe, expect, it } from "vitest";
import { createMockSupabaseServer } from "./mock";

const g = globalThis as typeof globalThis & { __servismateMockDb?: unknown };

describe("mock store: upsert dan mode admin", () => {
  beforeEach(() => {
    g.__servismateMockDb = undefined;
  });

  it("upsert memperbarui baris dengan kunci konflik yang sama", async () => {
    const admin = createMockSupabaseServer(null);
    const baris = (pendapatan: number) => ({ user_id: "A", minggu_mulai: "2026-12-14", pendapatan });
    await admin.from("weekly_summaries").upsert([baris(100)], { onConflict: "user_id,minggu_mulai" });
    await admin.from("weekly_summaries").upsert([baris(185)], { onConflict: "user_id,minggu_mulai" });
    const { data } = await admin.from("weekly_summaries").select("*");
    expect(data).toHaveLength(1);
    expect((data as { pendapatan: number }[])[0].pendapatan).toBe(185);
  });

  it("admin melihat semua pengguna, pengguna biasa hanya miliknya", async () => {
    const admin = createMockSupabaseServer(null);
    await admin.from("weekly_summaries").upsert(
      [
        { user_id: "A", minggu_mulai: "2026-12-14" },
        { user_id: "B", minggu_mulai: "2026-12-14" },
      ],
      { onConflict: "user_id,minggu_mulai" },
    );
    expect((await admin.from("weekly_summaries").select("*")).data).toHaveLength(2);
    const { data } = await createMockSupabaseServer("A").from("weekly_summaries").select("user_id");
    expect(data).toEqual([{ user_id: "A" }]);
  });
});
