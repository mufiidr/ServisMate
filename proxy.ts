import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  COOKIE_SESI_LOKAL,
  KUNCI_PUBLIK,
  OPSI_COOKIE,
  supabaseAktif,
  tandaiSupabaseOffline,
  urlServer,
} from "@/lib/supabase/konfig";

function adalahPermintaanHalaman(request: NextRequest): boolean {
  const dest = request.headers.get("sec-fetch-dest");
  const isRsc = request.headers.has("rsc") || request.headers.has("next-router-prefetch");
  // AI Studio Preview memuat aplikasi di dalam iframe (sec-fetch-dest: iframe).
  return dest === "document" || dest === "iframe" || (!dest && !isRsc);
}

function terapkanCookieLokal(request: NextRequest, response: NextResponse): NextResponse {
  if (request.cookies.get(COOKIE_SESI_LOKAL)?.value) return response;
  const uid = crypto.randomUUID();
  const isHttps =
    request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  request.cookies.set(COOKIE_SESI_LOKAL, uid);
  const nextRes = NextResponse.next({ request });
  nextRes.cookies.set(COOKIE_SESI_LOKAL, uid, {
    path: "/",
    httpOnly: false,
    sameSite: isHttps ? "none" : "lax",
    secure: isHttps,
  });
  return nextRes;
}

/** Menyegarkan sesi Supabase dan membuat sesi anonim pada kunjungan pertama (spec sesi-dan-navigasi). */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const permintaanHalaman = adalahPermintaanHalaman(request);

  if (!supabaseAktif()) {
    if (permintaanHalaman) {
      response = terapkanCookieLokal(request, response);
    }
    return response;
  }

  const isHttps =
    request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";

  try {
    const supabase = createServerClient(urlServer(), KUNCI_PUBLIK, {
      cookieOptions: OPSI_COOKIE,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list, headers) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, {
              ...options,
              sameSite: isHttps ? "none" : options?.sameSite,
              secure: isHttps ? true : options?.secure,
            }),
          );
          Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v));
        },
      },
    });

    const { data } = await supabase.auth.getClaims();
    if (!data?.claims?.sub && permintaanHalaman) {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) {
        tandaiSupabaseOffline();
        response = terapkanCookieLokal(request, response);
      }
    }
  } catch {
    tandaiSupabaseOffline();
    if (permintaanHalaman) {
      response = terapkanCookieLokal(request, response);
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!api/cron|_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|ikon|contoh|pola|offline).*)"],
};
