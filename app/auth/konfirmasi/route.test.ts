import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const auth = { exchangeCodeForSession: vi.fn(), verifyOtp: vi.fn() };
vi.mock("@/lib/supabase/server", () => ({ supabaseServer: async () => ({ auth }) }));
const { GET } = await import("./route");

const buka = async (q: string) => (await GET(new NextRequest(`https://servismate.vercel.app/auth/konfirmasi${q}`))).headers.get("location");

describe("GET /auth/konfirmasi", () => {
  beforeEach(() => {
    auth.exchangeCodeForSession.mockReset().mockResolvedValue({ error: null });
    auth.verifyOtp.mockReset().mockResolvedValue({ error: null });
  });

  it("code valid diarahkan ke /akun?email=ok", async () => {
    expect(await buka("?code=abc")).toBe("https://servismate.vercel.app/akun?email=ok");
    expect(auth.exchangeCodeForSession).toHaveBeenCalledWith("abc");
  });

  it("token_hash valid memakai verifyOtp", async () => {
    expect(await buka("?token_hash=t1&type=email_change")).toBe("https://servismate.vercel.app/akun?email=ok");
    expect(auth.verifyOtp).toHaveBeenCalledWith({ token_hash: "t1", type: "email_change" });
  });

  it("link kedaluwarsa, kosong, atau error diarahkan ke /akun?email=gagal", async () => {
    auth.exchangeCodeForSession.mockResolvedValue({ error: { code: "otp_expired" } });
    expect(await buka("?code=lama")).toBe("https://servismate.vercel.app/akun?email=gagal");
    expect(await buka("")).toBe("https://servismate.vercel.app/akun?email=gagal");
    auth.verifyOtp.mockRejectedValue(new Error("fetch failed"));
    expect(await buka("?token_hash=t1&type=email_change")).toBe("https://servismate.vercel.app/akun?email=gagal");
  });
});
