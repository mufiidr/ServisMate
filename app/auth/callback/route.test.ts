import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const tukar = vi.fn();
vi.mock("@/lib/supabase/konfig", () => ({ supabaseAktif: () => true }));
vi.mock("@/lib/supabase/server", () => ({
  supabaseServer: async () => ({ auth: { exchangeCodeForSession: tukar } }),
}));
const { GET } = await import("./route");

const panggil = async (query: string) => {
  const res = await GET(new Request(`http://localhost/auth/callback?${query}`));
  const lokasi = new URL(res.headers.get("location") ?? "");
  return lokasi.origin === "http://localhost" ? lokasi.pathname + lokasi.search : lokasi.href;
};

describe("GET /auth/callback", () => {
  beforeEach(() => tukar.mockReset().mockResolvedValue({ error: null }));

  it("sukses kembali ke next", async () => {
    expect(await panggil("code=abc&next=/atur")).toBe("/atur");
    expect(tukar).toHaveBeenCalledWith("abc");
  });

  it("next ke situs luar jatuh ke /atur", async () => {
    expect(await panggil("code=abc&next=https://jahat.com")).toBe("/atur");
    expect(await panggil("code=abc&next=//jahat.com")).toBe("/atur");
    expect(await panggil("code=abc&next=/%5Cjahat.com")).toBe("/atur");
  });

  it("akun Google sudah dipakai", async () => {
    expect(await panggil("error=server_error&error_code=identity_already_exists")).toBe("/atur?akun=sudah-dipakai");
    tukar.mockResolvedValue({ error: { code: "identity_already_exists" } });
    expect(await panggil("code=abc")).toBe("/atur?akun=sudah-dipakai");
  });

  it("dibatalkan atau gagal", async () => {
    expect(await panggil("error=access_denied")).toBe("/atur?akun=gagal");
    expect(await panggil("")).toBe("/atur?akun=gagal");
    tukar.mockResolvedValue({ error: { code: "bad_code_verifier" } });
    expect(await panggil("code=abc")).toBe("/atur?akun=gagal");
    expect(tukar).toHaveBeenCalledTimes(1);
  });
});
