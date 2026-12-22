import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/supabase/konfig", () => ({ supabaseAktif: () => true }));
const auth = {
  updateUser: vi.fn(),
  refreshSession: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
};
vi.mock("@/lib/supabase/server", () => ({ supabaseServer: async () => ({ auth }) }));
const { daftarAkun, masukAkun } = await import("./aksi-akun");

const form = (username: string, password: string) => {
  const f = new FormData();
  f.set("username", username);
  f.set("password", password);
  return f;
};
const ok = { data: {}, error: null };
const gagal = (code: string) => ({ data: {}, error: { code, message: code } });

describe("daftarAkun", () => {
  beforeEach(() => {
    Object.values(auth).forEach((f) => f.mockReset().mockResolvedValue(ok));
  });

  it("input tidak valid tidak memanggil Supabase", async () => {
    expect(await daftarAkun(null, form("an", "rahasia123"))).toMatchObject({
      pesan: "Username 3–20 karakter: huruf kecil, angka, titik, atau garis bawah.",
    });
    expect(await daftarAkun(null, form("andi", "1234567"))).toMatchObject({ pesan: "Password minimal 8 karakter." });
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("berhasil: email lalu password, lalu sesi disegarkan", async () => {
    expect(await daftarAkun(null, form("Andi_Servis", "rahasia123"))).toBeNull();
    expect(auth.updateUser).toHaveBeenNthCalledWith(1, { email: "andi_servis@servismate.vercel.app" });
    expect(auth.updateUser).toHaveBeenNthCalledWith(2, { password: "rahasia123" });
    expect(auth.refreshSession).toHaveBeenCalled();
  });

  it("username sudah dipakai", async () => {
    auth.updateUser.mockResolvedValueOnce(gagal("email_exists"));
    expect(await daftarAkun(null, form("andi", "rahasia123"))).toMatchObject({ pesan: "Username sudah dipakai." });
    expect(auth.updateUser).toHaveBeenCalledTimes(1);
  });

  it("password diulang sekali, lalu gagal umum", async () => {
    auth.updateUser.mockResolvedValueOnce(ok).mockResolvedValue(gagal("unexpected_failure"));
    const hasil = await daftarAkun(null, form("andi", "rahasia123"));
    expect(hasil).toMatchObject({ pesan: "Gagal memproses akun. Coba lagi." });
    expect(auth.updateUser).toHaveBeenCalledTimes(3);
    expect(JSON.stringify(hasil)).not.toContain("rahasia123");
  });

  it("layanan melempar error menjadi gagal umum", async () => {
    auth.updateUser.mockRejectedValue(new Error("fetch failed"));
    expect(await daftarAkun(null, form("andi", "rahasia123"))).toMatchObject({ pesan: "Gagal memproses akun. Coba lagi." });
  });
});

describe("masukAkun", () => {
  beforeEach(() => {
    Object.values(auth).forEach((f) => f.mockReset().mockResolvedValue(ok));
  });

  it("berhasil memakai email internal", async () => {
    expect(await masukAkun(null, form("andi_servis", "rahasia123"))).toBeNull();
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: "andi_servis@servismate.vercel.app", password: "rahasia123" });
  });

  it("kredensial salah atau format salah memberi pesan yang sama", async () => {
    auth.signInWithPassword.mockResolvedValue(gagal("invalid_credentials"));
    expect(await masukAkun(null, form("andi", "salah12345"))).toMatchObject({ pesan: "Username atau password salah." });
    expect(await masukAkun(null, form("a", "x"))).toMatchObject({ pesan: "Username atau password salah." });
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
