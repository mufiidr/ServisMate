import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { KUNCI_PUBLIK, OPSI_COOKIE, urlServer } from "@/lib/supabase/konfig";

/** Menyegarkan sesi Supabase dan membuat sesi anonim pada kunjungan pertama (spec sesi-dan-navigasi). */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(urlServer(), KUNCI_PUBLIK, {
    cookieOptions: OPSI_COOKIE,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) console.error("Gagal membuat sesi anonim:", error.message);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|ikon|contoh|pola|offline).*)"],
};
