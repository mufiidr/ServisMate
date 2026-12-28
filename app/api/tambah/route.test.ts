import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMockSupabaseServer } from "@/lib/supabase/mock";
import { hariIni, tambahHari } from "@/lib/domain/uang";

const USER = "66666666-6666-4666-8666-666666666666";
const ID = "77777777-7777-4777-8777-777777777777";
const JOB = "88888888-8888-4888-8888-888888888888";
const STOK = "99999999-9999-4999-8999-999999999999";
type Aksi = "select" | "insert" | "update" | "delete";
/** Panggilan ke-n pada tabel.aksi dijawab gangguan; `kode` meniru kode galat Postgres. */
let gagal: { di: `${string}.${Aksi}`; ke: number } | null = null;
let gangguan = false;
let tanpaSesi = false;

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/supabase/server", () => ({
  denganPengguna: async () => {
    if (tanpaSesi) throw new Error("NEXT_REDIRECT");
    const db = createMockSupabaseServer(USER);
    const from = (nama: string) => {
      const q = db.from(nama as never) as unknown as Record<Aksi, (...a: unknown[]) => unknown>;
      const galat = { data: null, error: { message: "koneksi putus" } };
      const buntu: object = new Proxy({}, {
        get: (_, k) => (k === "then" ? (ok: (v: unknown) => void) => ok(galat) : () => buntu),
      });
      let pertama = true;
      for (const aksi of ["select", "insert", "update", "delete"] as const) {
        const asli = q[aksi].bind(q);
        q[aksi] = (...a) => {
          // select() setelah update/delete bukan pembacaan baru.
          const dihitung = pertama;
          pertama = false;
          return dihitung && gagal?.di === `${nama}.${aksi}` && --gagal.ke === 0 ? buntu : asli(...a);
        };
      }
      return q;
    };
    return { supabase: { from }, userId: USER, gangguan };
  },
}));
const { POST } = await import("./route");

const db = () => createMockSupabaseServer(USER);
const isi = async (tabel: string) => ((await db().from(tabel as never).select("*")) as unknown as { data: Record<string, unknown>[] }).data;
const taruh = (tabel: string, baris: object) => db().from(tabel as never).insert(baris as never);
const kirim = async (jenis: string, form: Record<string, string>, tambahan: object = {}) => {
  const badan = { id: ID, jenis, dibuat: new Date().toISOString(), pemilik: USER, isi: form, ...tambahan };
  const res = await POST(new Request("http://x/api/tambah", { method: "POST", body: JSON.stringify(badan) }));
  return { status: res.status, isi: await res.json() };
};

const FORM: Record<string, Record<string, string>> = {
  pekerjaan: { pelanggan: "Bu Rina", perangkat: "TV", tarif_jasa: "100000", harga_sparepart: "0", janji_selesai: "" },
  pembayaran: { job_id: JOB, total: "50000", metode: "tunai", tanggal: "" },
  manual: { tipe: "keluar", total: "45000", toko: "Toko Jaya", kategori: "Sparepart", tanggal: "2026-12-20", job_id: "", metode: "tunai" },
  garansi: { job_id: JOB, keluhan: "Mati lagi", biaya_tambahan: "20000" },
  pakai_stok: { job_id: JOB, stock_item_id: STOK, qty: "2" },
  stok: { nama_item: "Relay", qty_sisa: "3", harga_beli: "5000" },
  toko: { toko: "Toko Jaya", kategori: "Sparepart" },
  kategori: { name: "Kurir", tipe: "keluar" },
};
const TABEL = ["transactions", "transaction_items", "warranty_claims", "stock_usages", "stock_items", "category_rules", "categories", "jobs"];

beforeEach(async () => {
  gagal = null;
  gangguan = tanpaSesi = false;
  vi.spyOn(console, "error").mockImplementation(() => {});
  for (const t of TABEL) await db().from(t as never).delete().eq("user_id", USER);
  await taruh("jobs", { id: JOB, pelanggan: "Budi", perangkat: "Kulkas", status: "selesai", tarif_jasa: 100000 });
  await taruh("stock_items", { id: STOK, nama_item: "Kapasitor", qty_sisa: 5, harga_beli: 1000 });
});

describe("POST /api/tambah", () => {
  it.each([
    ["jenis asing", "hapus", {}, 400],
    ["nominal nol", "pembayaran", { ...FORM.pembayaran, total: "0" }, 422],
    ["keperluan pribadi dikaitkan ke pekerjaan", "manual", { ...FORM.manual, kategori: "Ambil Pribadi", job_id: JOB }, 422],
    ["kategori tidak dikenal", "manual", { ...FORM.manual, kategori: "Asing" }, 422],
    ["pekerjaan tidak ada", "manual", { ...FORM.manual, job_id: ID }, 422],
    ["foto milik akun lain", "pekerjaan", { ...FORM.pekerjaan, foto_perangkat: "lain/perangkat/a.jpg" }, 422],
  ])("%s ditolak tanpa menyimpan", async (_, jenis, form, status) => {
    expect((await kirim(jenis, form)).status).toBe(status);
    expect(await isi("transactions")).toHaveLength(0);
    expect(await isi("jobs")).toHaveLength(1);
  });

  it("akun berbeda 409, tanpa sesi 401, gangguan 503", async () => {
    expect((await kirim("stok", FORM.stok, { pemilik: "lain" })).status).toBe(409);
    gangguan = true;
    expect((await kirim("stok", FORM.stok)).status).toBe(503);
    tanpaSesi = true;
    expect((await kirim("stok", FORM.stok)).status).toBe(401);
  });

  it.each([
    ["pekerjaan", "jobs", 2], ["pembayaran", "transactions", 1], ["manual", "transactions", 1], ["garansi", "warranty_claims", 1],
    ["garansi", "transactions", 1], ["garansi", "transaction_items", 1], ["pakai_stok", "stock_usages", 1], ["stok", "stock_items", 2],
    ["toko", "category_rules", 1], ["kategori", "categories", 1],
  ])("%s dikirim dua kali: %s tetap %i baris", async (jenis, tabel, jumlah) => {
    expect((await kirim(jenis, FORM[jenis])).status).toBe(200);
    expect((await kirim(jenis, FORM[jenis])).status).toBe(200);
    expect(await isi(tabel)).toHaveLength(jumlah);
  });

  it("id milik akun lain ditolak, bukan dianggap tersimpan", async () => {
    const lain = createMockSupabaseServer("44444444-4444-4444-8444-444444444444");
    await lain.from("transactions" as never).insert({ id: ID, total: 1 } as never);
    expect((await kirim("manual", FORM.manual)).status).toBe(422);
    await lain.from("transactions" as never).delete().eq("id", ID);
  });

  it("gagal membaca atau menulis adalah gangguan, bukan penolakan", async () => {
    for (const di of ["jobs.select", "transactions.insert"] as const) {
      gagal = { di, ke: 1 };
      expect((await kirim("pembayaran", FORM.pembayaran)).status).toBe(503);
    }
    expect(await isi("transactions")).toHaveLength(0);
  });

  it("tanggal mengikuti saat ditulis, kecuali jam HP di masa depan", async () => {
    const dibuat = "2026-12-23T18:00:00.000Z"; // 24 Des WIB
    await kirim("pekerjaan", FORM.pekerjaan, { dibuat });
    expect((await isi("jobs")).find((j) => j.id === ID)).toMatchObject({ tanggal_masuk: "2026-12-24" });
    await kirim("pembayaran", FORM.pembayaran, { dibuat });
    expect(await isi("transactions")).toMatchObject([{ tanggal: "2026-12-24", total: 50000, tipe: "masuk", job_id: JOB }]);
    await kirim("garansi", { ...FORM.garansi, biaya_tambahan: "0" }, { dibuat: "2099-01-01T00:00:00.000Z" });
    expect(await isi("warranty_claims")).toMatchObject([{ tanggal: hariIni() }]);
  });

  it("jadwal ambil dibandingkan dengan tanggal pekerjaan ditulis", async () => {
    const kemarin = new Date(Date.now() - 86_400_000);
    const form = { ...FORM.pekerjaan, janji_selesai: hariIni(kemarin) };
    expect((await kirim("pekerjaan", form, { dibuat: kemarin.toISOString() })).status).toBe(200);
    expect((await kirim("pekerjaan", { ...form, janji_selesai: tambahHari(hariIni(), -3) }, { id: STOK })).status).toBe(422);
  });

  it("tanggal bawaan Isi Manual dari jam HP yang terlalu maju ikut dikoreksi", async () => {
    await kirim("manual", { ...FORM.manual, tanggal: "2099-01-01" }, { dibuat: "2099-01-01T03:00:00.000Z" });
    expect(await isi("transactions")).toMatchObject([{ tanggal: hariIni() }]);
  });

  it("tanggal pilihan pengguna dan tempo dipertahankan", async () => {
    await kirim("manual", { ...FORM.manual, tempo: "on" });
    expect(await isi("transactions")).toMatchObject([{ id: ID, tanggal: "2026-12-20", tempo: true, input_method: "manual" }]);
  });
});

describe("dua kiriman tumpang tindih", () => {
  it.each([["pakai_stok", "stock_usages"], ["pembayaran", "transactions"]])("%s hanya berlaku sekali", async (jenis, tabel) => {
    const form = jenis === "pembayaran" ? { ...FORM.pembayaran, total: "100000" } : FORM[jenis];
    const hasil = await Promise.all([kirim(jenis, form), kirim(jenis, form)]);
    expect(hasil.map((h) => h.status).sort()).toEqual([200, 503]);
    expect((await kirim(jenis, form)).status).toBe(200);
    expect(await isi(tabel)).toHaveLength(1);
    expect(await isi("stock_items")).toMatchObject([{ qty_sisa: jenis === "pakai_stok" ? 3 : 5 }]);
  });
});

describe("pembayaran", () => {
  it("melebihi sisa tagihan ditolak beserta alasannya", async () => {
    await taruh("transactions", { total: 80000, tipe: "masuk", kategori: "Ongkos Servis", job_id: JOB });
    expect(await kirim("pembayaran", FORM.pembayaran)).toMatchObject({ status: 422, isi: { pesan: "Pembayaran melebihi sisa tagihan Rp20.000" } });
  });

  it("terputus sebelum ditandai lunas: kiriman ulang menandainya tanpa pembayaran kedua", async () => {
    await taruh("transactions", { id: ID, total: 100000, tipe: "masuk", kategori: "Ongkos Servis", job_id: JOB });
    expect((await kirim("pembayaran", { ...FORM.pembayaran, total: "100000" })).isi.pesan).toContain("lunas");
    expect((await isi("jobs"))[0].status).toBe("dibayar");
    expect(await isi("transactions")).toHaveLength(1);
  });

  it("cek ulang sesudah pembayaran gagal: tetap tercatat sekali dan dilaporkan tersimpan", async () => {
    gagal = { di: "transactions.select", ke: 3 }; // 1 = sudah ada?, 2 = sisa sebelum, 3 = sisa sesudah
    const r = await kirim("pembayaran", FORM.pembayaran);
    expect(r).toMatchObject({ status: 200, isi: { ok: true } });
    expect(r.isi.pesan).toContain("sisa tagihan belum bisa dicek");
    expect(await isi("transactions")).toHaveLength(1);
  });
});

describe("garansi", () => {
  it("terputus di antara biaya dan klaim: kiriman ulang melengkapinya", async () => {
    await taruh("transactions", { id: ID, total: 20000, tipe: "keluar", kategori: "Sparepart", job_id: JOB });
    expect((await kirim("garansi", FORM.garansi)).status).toBe(200);
    expect(await isi("transactions")).toHaveLength(1);
    expect(await isi("transaction_items")).toHaveLength(1);
    expect(await isi("warranty_claims")).toMatchObject([{ id: ID, transaction_id: ID, biaya_tambahan: 20000 }]);
  });

  it("klaim gagal disimpan: biayanya dibatalkan", async () => {
    gagal = { di: "warranty_claims.insert", ke: 1 };
    expect((await kirim("garansi", FORM.garansi)).status).toBe(503);
    expect(await isi("transactions")).toHaveLength(0);
  });
});

describe("pakai stok", () => {
  it("dikirim ulang tidak mengurangi stok dua kali", async () => {
    await kirim("pakai_stok", FORM.pakai_stok);
    await kirim("pakai_stok", FORM.pakai_stok);
    expect(await isi("stock_items")).toMatchObject([{ qty_sisa: 3 }]);
    expect(await isi("stock_usages")).toMatchObject([{ id: ID, qty: 2, harga_beli: 1000 }]);
  });

  it("habis terpakai: barisnya hilang dan kiriman ulang tetap berhasil", async () => {
    const semua = { ...FORM.pakai_stok, qty: "5" };
    expect((await kirim("pakai_stok", semua)).status).toBe(200);
    expect(await isi("stock_items")).toHaveLength(0);
    expect((await kirim("pakai_stok", semua)).status).toBe(200);
    expect((await kirim("pakai_stok", FORM.pakai_stok, { id: JOB })).status).toBe(422);
  });

  it("melebihi stok ditolak; pengurangan gagal membatalkan pemakaian", async () => {
    expect((await kirim("pakai_stok", { ...FORM.pakai_stok, qty: "6" })).isi.pesan).toBe("Stok Kapasitor hanya tersisa 5");
    gagal = { di: "stock_items.update", ke: 1 };
    expect((await kirim("pakai_stok", FORM.pakai_stok)).status).toBe(503);
    expect(await isi("stock_usages")).toHaveLength(0);
    expect(await isi("stock_items")).toMatchObject([{ qty_sisa: 5 }]);
  });
});
