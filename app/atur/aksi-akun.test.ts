import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (ke: string) => {
    throw new Error(`redirect:${ke}`);
  },
}));
const toples = new Map<string, string>();
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: (n: string) => (toples.has(n) ? { name: n, value: toples.get(n) } : undefined),
    getAll: () => [...toples].map(([name, value]) => ({ name, value })),
    set: (n: string, v: string) => toples.set(n, v),
    delete: (n: string) => toples.delete(n),
  }),
}));
const lokal = vi.fn(() => false);
const aktif = vi.fn(() => true);
const tandaiOffline = vi.fn();
vi.mock("@/lib/supabase/konfig", async (asli) => ({
  sesiHilang: (await asli<typeof import("@/lib/supabase/konfig")>()).sesiHilang,
  supabaseAktif: () => aktif(),
  modeLokal: () => lokal(),
  tandaiSupabaseOffline: tandaiOffline,
  COOKIE_SESI_LOKAL: "servismate-local-uid",
  OPSI_COOKIE: { name: "sb-servismate-auth-token" },
  opsiCookieLokal: () => ({}),
}));

const auth = {
  getClaims: vi.fn(),
  refreshSession: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  signInAnonymously: vi.fn(),
};
vi.mock("@/lib/supabase/server", () => ({ supabaseServer: async () => ({ auth }) }));

const tabel = {
  insert: vi.fn(),
  hapus: vi.fn(),
  cari: vi.fn(),
};
const adminAuth = { updateUserById: vi.fn(), getUserById: vi.fn(), createUser: vi.fn(), deleteUser: vi.fn() };
const admin = {
  from: () => ({
    insert: tabel.insert,
    delete: () => ({ eq: tabel.hapus }),
    select: () => ({ eq: () => ({ maybeSingle: tabel.cari }) }),
  }),
  auth: { admin: adminAuth },
};
vi.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: () => admin }));
const { daftarAkun, daftarDariLayar, keluarAkun, masukAkun, masukDariLayar, masukTamu } = await import("./aksi-akun");

const form = (username: string, password: string) => {
  const f = new FormData();
  f.set("username", username);
  f.set("password", password);
  return f;
};
const ok = { data: {}, error: null };
const gagal = (code: string) => ({ data: {}, error: { code, message: code } });

beforeEach(() => {
  toples.clear();
  lokal.mockReturnValue(false);
  aktif.mockReturnValue(true);
  tandaiOffline.mockClear();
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

describe("daftar tanpa sesi", () => {
  beforeEach(() => {
    auth.getClaims.mockResolvedValue({ data: null, error: null });
    adminAuth.createUser.mockResolvedValue({ data: { user: { id: "baru" } }, error: null });
  });

  it("berhasil: akun, profil, lalu masuk, tanpa akun tamu", async () => {
    await expect(daftarDariLayar(null, form("Andi_Servis", "rahasia123"))).rejects.toThrow("redirect:/");
    const email = "andi_servis@servismate.vercel.app";
    expect(adminAuth.createUser).toHaveBeenCalledWith({ email, password: "rahasia123", email_confirm: true });
    expect(tabel.insert).toHaveBeenCalledWith({ user_id: "baru", username: "andi_servis" });
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email, password: "rahasia123" });
    expect(auth.signInAnonymously).not.toHaveBeenCalled();
    expect(adminAuth.deleteUser).not.toHaveBeenCalled();
  });

  it("email internal sudah ada: username dipakai, tidak ada yang dihapus", async () => {
    adminAuth.createUser.mockResolvedValue({ data: { user: null }, error: { code: "email_exists" } });
    expect(await daftarDariLayar(null, form("andi", "rahasia123"))).toEqual({ pesan: "Username sudah dipakai.", username: "andi" });
    expect(tabel.insert).not.toHaveBeenCalled();
    expect(adminAuth.deleteUser).not.toHaveBeenCalled();
  });

  it.each([["23505", "Username sudah dipakai."], ["lain", "Gagal memproses akun. Coba lagi."]])("profil gagal (%s): hanya pengguna baru yang dihapus", async (kode, pesan) => {
    tabel.insert.mockResolvedValue(gagal(kode));
    expect(await daftarDariLayar(null, form("andi", "rahasia123"))).toMatchObject({ pesan });
    expect(adminAuth.deleteUser).toHaveBeenCalledExactlyOnceWith("baru");
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("gagal masuk otomatis: akun tetap ada dan pengguna diminta masuk", async () => {
    auth.signInWithPassword.mockResolvedValue(gagal("unexpected_failure"));
    expect(await daftarDariLayar(null, form("andi", "rahasia123"))).toEqual({
      pesan: "Akun sudah dibuat. Silakan masuk.", masuk: true, username: "andi",
    });
    expect(adminAuth.deleteUser).not.toHaveBeenCalled();
  });
});

describe("masukTamu", () => {
  it("membuat satu akun tamu lalu ke Beranda", async () => {
    auth.getClaims.mockResolvedValue({ data: null, error: null });
    await expect(masukTamu()).rejects.toThrow("redirect:/");
    expect(auth.signInAnonymously).toHaveBeenCalledOnce();
  });

  it("sesi sudah ada: tidak membuat tamu kedua", async () => {
    await expect(masukTamu()).rejects.toThrow("redirect:/");
    expect(auth.signInAnonymously).not.toHaveBeenCalled();
  });

  it("gagal atau Supabase gangguan: pesan, tanpa beralih ke cadangan lokal", async () => {
    auth.getClaims.mockResolvedValue({ data: null, error: null });
    auth.signInAnonymously.mockResolvedValueOnce(gagal("over_request_rate_limit"));
    expect(await masukTamu()).toEqual({ pesan: "Gagal memulai. Coba lagi." });
    auth.signInAnonymously.mockRejectedValueOnce(new Error("fetch failed"));
    expect(await masukTamu()).toEqual({ pesan: "Gagal memulai. Coba lagi." });
    aktif.mockReturnValue(false);
    expect(await masukTamu()).toEqual({ pesan: "Gagal memulai. Coba lagi." });
    expect(tandaiOffline).not.toHaveBeenCalled();
    expect(toples.size).toBe(0);
  });

  it("mode lokal memakai cookie dan mempertahankan yang sudah ada", async () => {
    lokal.mockReturnValue(true);
    await expect(masukTamu()).rejects.toThrow("redirect:/");
    const uid = toples.get("servismate-local-uid");
    expect(uid).toMatch(/^[0-9a-f-]{36}$/);
    await expect(masukTamu()).rejects.toThrow("redirect:/");
    expect(toples.get("servismate-local-uid")).toBe(uid);
  });
});

describe("gangguan saat membaca sesi tidak menimpa sesi lama", () => {
  it.each([[{ status: 503 }], [{ status: 429 }], [{ status: 0 }]])("%o", async (error) => {
    auth.getClaims.mockResolvedValue({ data: null, error });
    expect(await masukTamu()).toEqual({ pesan: "Gagal memulai. Coba lagi." });
    expect(await daftarAkun(null, form("andi", "rahasia123"))).toMatchObject({ pesan: "Gagal memproses akun. Coba lagi." });
    expect(await daftarDariLayar(null, form("andi", "rahasia123"))).toMatchObject({ pesan: "Gagal memproses akun. Coba lagi." });
    expect(auth.signInAnonymously).not.toHaveBeenCalled();
    expect(adminAuth.createUser).not.toHaveBeenCalled();
  });

  it("form di /akun tanpa sesi tidak membuat akun kosong", async () => {
    auth.getClaims.mockResolvedValue({ data: null, error: null });
    expect(await daftarAkun(null, form("andi", "rahasia123"))).toMatchObject({ pesan: "Sesi habis. Muat ulang halaman." });
    expect(adminAuth.createUser).not.toHaveBeenCalled();
  });
});

describe("masuk dan keluar", () => {
  it("masuk dari layar masuk menuju Beranda, dan tetap di tempat bila salah", async () => {
    await expect(masukDariLayar(null, form("andi@gmail.com", "rahasia123"))).rejects.toThrow("redirect:/");
    auth.signInWithPassword.mockResolvedValue(gagal("invalid_credentials"));
    expect(await masukDariLayar(null, form("andi@gmail.com", "salah1234"))).toMatchObject({ pesan: "Username/email atau password salah.", username: "andi@gmail.com" });
  });

  it("keluar selalu menghapus cookie sesi dan tidak membuat tamu", async () => {
    toples.set("sb-servismate-auth-token.0", "a").set("sb-servismate-auth-token.1", "b").set("lain", "c");
    auth.signOut.mockRejectedValue(new Error("fetch failed"));
    await expect(keluarAkun()).rejects.toThrow("redirect:/masuk");
    expect([...toples.keys()]).toEqual(["lain"]);
    expect(auth.signInAnonymously).not.toHaveBeenCalled();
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
