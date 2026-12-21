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

  it("anonim untuk sesi anonim", async () => {
    klaim.mockReturnValue({ sub: "u1", is_anonymous: true, email: "" });
    expect(await statusAkun()).toEqual({ anonim: true, email: null });
  });

  it("email untuk akun Google tertaut", async () => {
    klaim.mockReturnValue({ sub: "u1", is_anonymous: false, email: "andi@gmail.com" });
    expect(await statusAkun()).toEqual({ anonim: false, email: "andi@gmail.com" });
  });

  it("null tanpa sesi", async () => {
    klaim.mockReturnValue(null);
    expect(await statusAkun()).toBeNull();
  });
});
