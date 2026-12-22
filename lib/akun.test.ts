import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const aktif = vi.fn(() => true);
const klaim = vi.fn<() => Record<string, unknown> | null>();
const user = vi.fn<() => Record<string, unknown> | null>();
const baris = vi.fn<() => Record<string, unknown> | null>();
const tandaUrl = vi.fn();
vi.mock("./supabase/konfig", () => ({ supabaseAktif: () => aktif(), modeLokal: () => !aktif() }));
vi.mock("./supabase/server", () => ({
  denganPengguna: async () => ({
    supabase: {
      auth: {
        getClaims: async () => ({ data: { claims: klaim() } }),
        getUser: async () => ({ data: { user: user() } }),
      },
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: baris() }) }) }) }),
      storage: { from: () => ({ createSignedUrl: tandaUrl }) },
    },
  }),
}));
const { profilSaya, statusAkun } = await import("./data");

beforeEach(() => {
  aktif.mockReturnValue(true);
  baris.mockReturnValue(null);
});

describe("statusAkun", () => {
  it("null di mode penyimpanan lokal", async () => {
    aktif.mockReturnValue(false);
    expect(await statusAkun()).toBeNull();
  });

  it("anonim untuk klaim tanpa email", async () => {
    klaim.mockReturnValue({ sub: "u1", is_anonymous: true, email: "" });
    expect(await statusAkun()).toEqual({ anonim: true });
    klaim.mockReturnValue({ sub: "u1" });
    expect(await statusAkun()).toEqual({ anonim: true });
  });

  it("bukan anonim untuk email internal maupun asli", async () => {
    klaim.mockReturnValue({ sub: "u1", email: "andi_servis@servismate.vercel.app" });
    expect(await statusAkun()).toEqual({ anonim: false });
    klaim.mockReturnValue({ sub: "u1", email: "andi@gmail.com" });
    expect(await statusAkun()).toEqual({ anonim: false });
  });

  it("null tanpa sesi", async () => {
    klaim.mockReturnValue(null);
    expect(await statusAkun()).toBeNull();
  });
});

describe("profilSaya", () => {
  it("null untuk anonim dan mode lokal", async () => {
    user.mockReturnValue({ id: "u1", email: "" });
    expect(await profilSaya()).toBeNull();
    aktif.mockReturnValue(false);
    expect(await profilSaya()).toBeNull();
  });

  it("email internal: belum ada email, username dari profil", async () => {
    user.mockReturnValue({ id: "u1", email: "andi_servis@servismate.vercel.app", new_email: "andi@gmail.com" });
    baris.mockReturnValue({ username: "andi.servis", nama_lengkap: "Andi", nama_usaha: null, no_hp: null, alamat: null, foto_path: null });
    expect(await profilSaya()).toEqual({
      username: "andi.servis",
      nama_lengkap: "Andi",
      nama_usaha: null,
      no_hp: null,
      alamat: null,
      email: null,
      emailMenunggu: "andi@gmail.com",
      fotoUrl: null,
    });
  });

  it("email asli terverifikasi dan foto memakai signed URL", async () => {
    user.mockReturnValue({ id: "u1", email: "andi@gmail.com" });
    baris.mockReturnValue({ username: "andi_servis", foto_path: "u1/avatar.jpg" });
    tandaUrl.mockResolvedValue({ data: { signedUrl: "https://x/foto" } });
    const p = await profilSaya();
    expect(p).toMatchObject({ username: "andi_servis", email: "andi@gmail.com", emailMenunggu: null, fotoUrl: "https://x/foto" });
    expect(tandaUrl).toHaveBeenCalledWith("u1/avatar.jpg", 3600);
  });

  it("tanpa baris profil: username dari email internal", async () => {
    user.mockReturnValue({ id: "u1", email: "andi_servis@servismate.vercel.app" });
    expect(await profilSaya()).toMatchObject({ username: "andi_servis", email: null });
  });
});
