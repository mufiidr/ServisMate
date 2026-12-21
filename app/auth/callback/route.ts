import { NextResponse } from "next/server";
import { supabaseAktif } from "@/lib/supabase/konfig";
import { supabaseServer } from "@/lib/supabase/server";

const SUDAH_DIPAKAI = "identity_already_exists";

/** Menyelesaikan alur OAuth Google (tautkan atau masuk), lalu kembali ke aplikasi (spec akun-pengguna). */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const ke = (path: string) => NextResponse.redirect(new URL(path, url.origin));
  const code = url.searchParams.get("code");

  if (url.searchParams.get("error_code") === SUDAH_DIPAKAI) return ke("/atur?akun=sudah-dipakai");
  if (url.searchParams.get("error") || !code || !supabaseAktif()) return ke("/atur?akun=gagal");

  const supabase = await supabaseServer();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return ke(error.code === SUDAH_DIPAKAI ? "/atur?akun=sudah-dipakai" : "/atur?akun=gagal");

  // Hanya path relatif agar tidak bisa dipakai untuk open redirect.
  const next = url.searchParams.get("next") ?? "";
  return ke(/^\/(?![/\\])/.test(next) ? next : "/atur");
}
