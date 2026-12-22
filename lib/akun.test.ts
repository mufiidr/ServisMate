import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const aktif = vi.fn(() => true);
const klaim = vi.fn<() => Record<string, unknown> | null>();
vi.mock("./supabase/konfig", () => ({ supabaseAktif: () => aktif() }));
vi.mock("./supabase/server", () => ({
  denganPengguna: async () => ({ supabase: { auth: { getClaims: async () => ({ data: { claims: klaim() } }) } } }),
}));
const { statusAkun } = await import("./data");

describe("statusAkun", () => {
  beforeEach(() => aktif.mockReturnValue(true));

  it("null di mode penyimpanan lokal", async () => {
    aktif.mockReturnValue(false);
    expect(await statusAkun()).toBeNull();
  });

  it("anonim untuk klaim tanpa email", async () => {
    klaim.mockReturnValue({ sub: "u1", is_anonymous: true, email: "" });
    expect(await statusAkun()).toEqual({ anonim: true, username: null });
    klaim.mockReturnValue({ sub: "u1" });
    expect(await statusAkun()).toEqual({ anonim: true, username: null });
  });

  it("username untuk akun permanen", async () => {
    klaim.mockReturnValue({ sub: "u1", is_anonymous: false, email: "andi_servis@servismate.vercel.app" });
    expect(await statusAkun()).toEqual({ anonim: false, username: "andi_servis" });
  });

  it("null tanpa sesi", async () => {
    klaim.mockReturnValue(null);
    expect(await statusAkun()).toBeNull();
  });
});
