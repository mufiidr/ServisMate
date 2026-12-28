import { beforeEach, describe, expect, it, vi } from "vitest";
import { ambilStorageLokal, createMockSupabaseServer } from "@/lib/supabase/mock";
import { hariIni } from "@/lib/domain/uang";

const USER = "22222222-2222-4222-8222-222222222222";
const ID = "33333333-3333-4333-8333-333333333333";
let gagalSisipKe: string | null = null; // tabel yang insert-nya gagal satu kali
let gangguan = false;
let total = 45000;
const giliran = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/supabase/server", () => ({
  denganPengguna: async () => {
    const db = createMockSupabaseServer(USER);
    const from = (nama: string) => {
      const q = db.from(nama as never);
      if (gagalSisipKe !== nama) return q;
      const galat = { data: null, error: { message: "koneksi putus" } };
      const hasil = Object.assign(Promise.resolve(galat), { select: () => ({ single: async () => galat }) });
      return Object.assign(q, { insert: () => ((gagalSisipKe = null), hasil) });
    };
    return { supabase: { from, storage: db.storage }, userId: USER, gangguan };
  },
}));
const bacaStruk = vi.fn(async () => ({
  terbaca: true, merchant_name: "Toko Jaya", transaction_date: "2026-12-20", total_amount: 45000, confidence: 0.9,
  items: [{ item_name: "IC", quantity: 1, unit_price: 45000, subtotal: 45000, category: "Sparepart", is_uncertain: false }],
}));
vi.mock("@/lib/agent/gemini", () => ({ buatGemini: () => ({ giliran, bacaStruk }) }));
const { POST } = await import("./route");

const db = () => createMockSupabaseServer(USER);
const isi = async (tabel: string) => ((await db().from(tabel as never).select("*")) as unknown as { data: Record<string, unknown>[] }).data;
const kirim = async (tambahan: object = {}) => {
  const res = await POST(new Request("http://x/api/agen", { method: "POST", body: JSON.stringify({ jenis: "chat", teks: "beli IC 45 ribu", ...tambahan }) }));
  return { status: res.status, isi: await res.json() };
};

beforeEach(async () => {
  gagalSisipKe = null;
  gangguan = false;
  total = 45000;
  giliran.mockReset().mockImplementation(async () => ({
    content: { role: "model", parts: [] },
    calls: [{ name: "simpan_transaksi", args: { total, kategori: "Sparepart", nama_item: "IC", alasan: "" } }],
  }));
  vi.spyOn(console, "error").mockImplementation(() => {});
  await db().from("transactions" as never).delete().eq("user_id", USER);
});

describe("POST /api/agen untuk catatan dari antrean", () => {
  it("catatan baru memakai id dari HP dan tetap bertanya bila ragu", async () => {
    const r = await kirim({ id: ID, pemilik: USER, dibuat: new Date().toISOString() });
    expect(r).toMatchObject({ status: 200, isi: { ok: true } });
    expect(r.isi.pertanyaan).toBeTruthy();
    expect(await isi("transactions")).toMatchObject([{ id: ID, total: 45000, menunggu_konfirmasi: true }]);
  });

  it("kiriman ulang tidak menambah transaksi dan tidak memanggil AI", async () => {
    await kirim({ id: ID });
    giliran.mockClear();
    expect(await kirim({ id: ID })).toMatchObject({ status: 200, isi: { ok: true, hasil: { pesan: "Catatan ini sudah tercatat." } } });
    expect(giliran).not.toHaveBeenCalled();
    expect(await isi("transactions")).toHaveLength(1);
  });

  it("dua kiriman yang berpacu menghasilkan satu transaksi", async () => {
    const hasil = await Promise.all([kirim({ id: ID }), kirim({ id: ID })]);
    // Yang kalah diminta mencoba lagi, karena yang menang masih bisa gagal.
    expect(hasil.map((h) => h.status).sort()).toEqual([200, 503]);
    expect((await kirim({ id: ID })).status).toBe(200);
    expect(giliran).toHaveBeenCalledTimes(2);
    expect(await isi("transactions")).toHaveLength(1);
    expect(await isi("agent_questions")).toHaveLength(1);
  });

  it("menolak catatan akun lain", async () => {
    expect(await kirim({ id: ID, pemilik: "akun-lain" })).toMatchObject({ status: 409, isi: { kode: "AKUN_LAIN" } });
    expect(await isi("transactions")).toHaveLength(0);
  });

  it("id milik akun lain tidak dianggap sudah tercatat", async () => {
    const lain = createMockSupabaseServer("44444444-4444-4444-8444-444444444444");
    await lain.from("transactions" as never).insert({ id: ID, total: 1000 });
    expect((await kirim({ id: ID })).status).toBe(422);
    await lain.from("transactions" as never).delete().eq("id", ID);
  });

  it("tanggal mengikuti saat ditulis dalam WIB, kecuali jam HP di masa depan", async () => {
    await kirim({ id: ID, dibuat: "2026-12-23T18:00:00.000Z" });
    expect(await isi("transactions")).toMatchObject([{ tanggal: "2026-12-24" }]);
    await db().from("transactions" as never).delete().eq("user_id", USER);
    await kirim({ id: ID, dibuat: "2099-01-01T00:00:00.000Z" });
    expect(await isi("transactions")).toMatchObject([{ tanggal: hariIni() }]);
  });

  it.each(["transaction_items", "agent_steps", "agent_questions"])("gagal menyimpan %s: dibatalkan, lalu kiriman ulang lengkap", async (tabel) => {
    gagalSisipKe = tabel;
    expect(await kirim({ id: ID })).toMatchObject({ status: 503, isi: { kode: "GANGGUAN" } });
    expect(await isi("transactions")).toHaveLength(0);
    expect((await kirim({ id: ID })).isi.pertanyaan).toBeTruthy();
    expect(await isi("transactions")).toHaveLength(1);
    expect(await isi("transaction_items")).toHaveLength(1);
  });

  it("draf tanpa pertanyaan: ditunggu bila baru, diproses ulang bila sudah lama", async () => {
    const setengah = (created_at: string) => db().from("transactions" as never).insert({ id: ID, total: 1, menunggu_konfirmasi: true, created_at });
    await setengah(new Date().toISOString());
    expect((await kirim({ id: ID })).status).toBe(503);
    await db().from("transactions" as never).delete().eq("id", ID);
    await setengah("2026-12-20T00:00:00.000Z");
    expect((await kirim({ id: ID })).isi.pertanyaan).toBeTruthy();
    expect(await isi("transactions")).toMatchObject([{ id: ID, total: 45000 }]);
  });

  it("dua catatan berisi sama menjadi dua transaksi", async () => {
    await kirim({ id: ID });
    await kirim({ id: "55555555-5555-4555-8555-555555555555" });
    expect(await isi("transactions")).toHaveLength(2);
  });

  it("dua pekerjaan cocok: disimpan sebagai draf dengan pilihan keduanya", async () => {
    const ids: string[] = [];
    for (const pelanggan of ["Andi", "Budi"]) {
      const { data } = (await db().from("jobs" as never).insert({ pelanggan, perangkat: "HP" }).select("id").single()) as unknown as { data: { id: string } };
      ids.push(data.id);
    }
    giliran.mockResolvedValue({ content: { role: "model", parts: [] }, calls: [{ name: "simpan_transaksi", args: { total, kategori: "Sparepart", kandidat_job_ids: ids, alasan: "" } }] });
    const r = await kirim({ id: ID });
    expect(r.isi.pertanyaan.pilihan.slice(0, 2).map((p: { nilai: string }) => p.nilai)).toEqual(ids.map((i) => `job:${i}`));
    expect(await isi("transactions")).toMatchObject([{ menunggu_konfirmasi: true, job_id: null }]);
    await db().from("jobs" as never).delete().eq("user_id", USER);
  });

  it("foto dari antrean: kiriman ulang tidak menambah transaksi dan tidak memanggil AI", async () => {
    const path = `${USER}/${ID}.jpg`;
    ambilStorageLokal().set(path, { bytes: new Uint8Array([1]), mime: "image/jpeg" });
    giliran.mockResolvedValueOnce({ content: { role: "model", parts: [] }, calls: [{ name: "baca_struk", args: {} }] });
    const foto = { jenis: "foto", path, id: ID, pemilik: USER, dibuat: new Date().toISOString() };
    expect((await kirim(foto)).status).toBe(200);
    giliran.mockClear();
    bacaStruk.mockClear();
    expect((await kirim(foto)).isi.hasil.pesan).toBe("Catatan ini sudah tercatat.");
    expect(giliran).not.toHaveBeenCalled();
    expect(bacaStruk).not.toHaveBeenCalled();
    expect(await isi("transactions")).toMatchObject([{ id: ID, input_method: "foto", total: 45000 }]);
    expect((await kirim({ ...foto, pemilik: "akun-lain" })).status).toBe(409);
  });

  it("nominal besar menunggu konfirmasi", async () => {
    total = 1500000;
    expect((await kirim({ id: ID })).isi.hasil.keputusan).toBe("berisiko");
    expect(await isi("transactions")).toMatchObject([{ menunggu_konfirmasi: true }]);
  });

  it("permintaan lama tanpa isian baru tetap berlaku; gangguan dijawab 503", async () => {
    expect((await kirim()).status).toBe(200);
    expect((await kirim()).status).toBe(200);
    expect(await isi("transactions")).toHaveLength(2);
    gangguan = true;
    expect(await kirim()).toMatchObject({ status: 503, isi: { kode: "GANGGUAN" } });
    expect((await kirim({ id: "bukan-uuid" })).status).toBe(400);
  });
});
