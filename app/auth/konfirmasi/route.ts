import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

/** Tujuan link konfirmasi email dari Supabase; hasilnya diterjemahkan halaman /akun (design profil-pengguna §3). */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  let berhasil = false;
  try {
    const supabase = await supabaseServer();
    if (code) berhasil = !(await supabase.auth.exchangeCodeForSession(code)).error;
    else if (tokenHash && type) berhasil = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  } catch {
    berhasil = false;
  }
  return NextResponse.redirect(new URL(`/akun?email=${berhasil ? "ok" : "gagal"}`, url.origin));
}
