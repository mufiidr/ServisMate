import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/supabase/konfig", () => ({ supabaseAktif: () => true }));

const auth = {
  getClaims: vi.fn(),
  refreshSession: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
};
vi.mock("@/lib/supabase/server", () => ({ supabaseServer: async () => ({ auth }) }));

const tabel = {
  insert: vi.fn(),
  hapus: vi.fn(),
  cari: vi.fn(),
};
const adminAuth = { updateUserById: vi.fn(), getUserById: vi.fn() };
const admin = {
  from: () => ({
    insert: tabel.insert,
    delete: () => ({ eq: tabel.hapus }),
    select: () => ({ eq: () => ({ maybeSingle: tabel.cari }) }),
  }),
  auth: { admin: adminAuth },
};
vi.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: () => admin }));
const { daftarAkun, masukAkun } = await import("./aksi-akun");

const form = (username: string, password: string) => {
  const f = new FormData();
  f.set("username", username);
  f.set("password", password);
  return f;
};
const ok = { data: {}, error: null };
const gagal = (code: string) => ({ data: {}, error: { code, message: code } });

beforeEach(() => {
  for (const f of [...Object.values(auth), ...Object.values(tabel), ...Object.values(adminAuth)]) f.mockReset().mockResolvedValue(ok);
  auth.getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } } });
  tabel.cari.mockResolvedValue({ data: null });
});

describe("daftarAkun", () => {
  it("input tidak valid tidak memanggil Supabase", async () => {
    expect(await daftarAkun(null, form("an", "rahasia123"))).toMatchObject({
      pesan: "Username 3–20 karakter: huruf kecil, angka, titik, atau garis bawah.",
    });
    expect(await daftarAkun(null, form("andi", "1234567"))).toMatchObject({ pesan: "Password minimal 8 karakter." });
    expect(tabel.insert).not.toHaveBeenCalled();
  });

  it("berhasil: profil, lalu akun admin terkonfirmasi tanpa email, lalu sesi disegarkan", async () => {
    expect(await daftarAkun(null, form("Andi_Servis", "rahasia123"))).toBeNull();
    expect(tabel.insert).toHaveBeenCalledWith({ user_id: "u1", username: "andi_servis" });
    expect(adminAuth.updateUserById).toHaveBeenCalledWith("u1", {
      email: "andi_servis@servismate.vercel.app",
      password: "rahasia123",
      email_confirm: true,
    });
    expect(auth.refreshSession).toHaveBeenCalled();
  });

  it("username sudah dipakai (unik di profiles)", async () => {
    tabel.insert.mockResolvedValue(gagal("23505"));
    expect(await daftarAkun(null, form("andi", "rahasia123"))).toMatchObject({ pesan: "Username sudah dipakai." });
    expect(adminAuth.updateUserById).not.toHaveBeenCalled();
  });

  it("akun admin gagal: profil dihapus lagi dan pesan umum tanpa password", async () => {
    adminAuth.updateUserById.mockResolvedValue(gagal("unexpected_failure"));
    const hasil = await daftarAkun(null, form("andi", "rahasia123"));
    expect(hasil).toMatchObject({ pesan: "Gagal memproses akun. Coba lagi." });
    expect(tabel.hapus).toHaveBeenCalledWith("user_id", "u1");
    expect(JSON.stringify(hasil)).not.toContain("rahasia123");
  });

  it("sesi yang sudah punya akun tidak bisa mendaftar lagi", async () => {
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: "u1", email: "budi@servismate.vercel.app" } } });
    expect(await daftarAkun(null, form("andi", "rahasia123"))).toMatchObject({ pesan: "Gagal memproses akun. Coba lagi." });
    expect(tabel.insert).not.toHaveBeenCalled();
  });

  it("layanan melempar error menjadi gagal umum", async () => {
    tabel.insert.mockRejectedValue(new Error("fetch failed"));
    expect(await daftarAkun(null, form("andi", "rahasia123"))).toMatchObject({ pesan: "Gagal memproses akun. Coba lagi." });
  });
});

describe("masukAkun", () => {
  it("email langsung dipakai untuk masuk", async () => {
    expect(await masukAkun(null, form("Andi@Gmail.com", "rahasia123"))).toBeNull();
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: "andi@gmail.com", password: "rahasia123" });
    expect(tabel.cari).not.toHaveBeenCalled();
  });

  it("username dicari lewat profil dan memakai email login saat ini", async () => {
    tabel.cari.mockResolvedValue({ data: { user_id: "u1" } });
    adminAuth.getUserById.mockResolvedValue({ data: { user: { email: "andi@gmail.com" } }, error: null });
    expect(await masukAkun(null, form("andi_servis", "rahasia123"))).toBeNull();
    expect(adminAuth.getUserById).toHaveBeenCalledWith("u1");
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: "andi@gmail.com", password: "rahasia123" });
  });

  it("username tanpa profil memakai email internal", async () => {
    expect(await masukAkun(null, form("andi_servis", "rahasia123"))).toBeNull();
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: "andi_servis@servismate.vercel.app", password: "rahasia123" });
  });

  it("semua kegagalan kredensial memberi pesan yang sama", async () => {
    auth.signInWithPassword.mockResolvedValue(gagal("invalid_credentials"));
    const pesan = { pesan: "Username/email atau password salah." };
    expect(await masukAkun(null, form("andi", "salah12345"))).toMatchObject(pesan);
    expect(await masukAkun(null, form("andi@gmail.com", "salah12345"))).toMatchObject(pesan);
    expect(await masukAkun(null, form("a b", "x"))).toMatchObject(pesan);
    expect(await masukAkun(null, form("", "rahasia123"))).toMatchObject(pesan);
  });

  it("error lain menjadi gagal umum", async () => {
    auth.signInWithPassword.mockResolvedValue(gagal("over_request_rate_limit"));
    expect(await masukAkun(null, form("andi", "rahasia123"))).toMatchObject({ pesan: "Gagal memproses akun. Coba lagi." });
  });
});

describe("isian dipertahankan", () => {
  it("username dikembalikan bersama pesan, password tidak", async () => {
    const hasil = await daftarAkun(null, form("andi servis", "rahasia123"));
    expect(hasil?.username).toBe("andi servis");
    expect(JSON.stringify(hasil)).not.toContain("rahasia123");
  });
});
