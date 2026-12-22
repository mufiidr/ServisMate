import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  COOKIE_SESI_LOKAL,
  KUNCI_PUBLIK,
  modeLokal,
  OPSI_COOKIE,
  sesiHilang,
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

const adalahHttps = (request: NextRequest) =>
  request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";

/** Redirect yang tetap membawa cookie hasil penyegaran atau penghapusan sesi. */
function alihkan(request: NextRequest, tujuan: string, response: NextResponse): NextResponse {
  const hasil = NextResponse.redirect(new URL(tujuan, request.url));
  response.cookies.getAll().forEach((c) => hasil.cookies.set(c));
  return hasil;
}

/** Keputusan untuk permintaan sesuai ada tidaknya sesi (spec sesi-dan-navigasi: Layar masuk). */
function gerbang(request: NextRequest, response: NextResponse, adaSesi: boolean): NextResponse {
  const jalur = request.nextUrl.pathname;
  const halaman = adalahPermintaanHalaman(request);
  if (adaSesi) return halaman && jalur === "/masuk" && request.method === "GET" ? alihkan(request, "/", response) : response;
  if (jalur.startsWith("/api/")) {
    const pesan = "Sesi habis. Muat ulang halaman.";
    return NextResponse.json({ ok: false, kode: "SESI", pesan, error: pesan }, { status: 401 });
  }
  if (!halaman || jalur === "/masuk" || jalur === "/auth/konfirmasi") return response;
  // Hasil tautan konfirmasi email yang dibuka di browser tanpa sesi.
  const gagalEmail = jalur === "/akun" && request.nextUrl.searchParams.get("email") === "gagal";
  return alihkan(request, gagalEmail ? "/masuk?email=gagal" : "/masuk", response);
}

/** Saat Supabase gangguan: cookie sesi diteruskan seperti semula, karena auth-js bisa menghapusnya (misalnya pada 429). */
function saatGangguan(request: NextRequest, asal: Headers): NextResponse {
  const response = NextResponse.next({ request: { headers: asal } });
  return asal.get("cookie")?.includes(OPSI_COOKIE.name) ? response : gerbang(request, response, false);
}

/** Menyegarkan sesi dan mengarahkan perangkat tanpa sesi ke layar masuk (spec sesi-dan-navigasi). */
export async function proxy(request: NextRequest) {
  const asal = new Headers(request.headers);
  let response = NextResponse.next({ request });

  if (modeLokal()) return gerbang(request, response, Boolean(request.cookies.get(COOKIE_SESI_LOKAL)?.value));
  if (!supabaseAktif()) return saatGangguan(request, asal);

  const isHttps = adalahHttps(request);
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

    const { data, error } = await supabase.auth.getClaims();
    const adaSesi = Boolean(data?.claims?.sub);
    if (adaSesi || sesiHilang(error)) {
      // Sisa cadangan lokal membuat unggahan foto di browser salah tujuan setelah Supabase pulih.
      if (request.cookies.get(COOKIE_SESI_LOKAL)) response.cookies.delete(COOKIE_SESI_LOKAL);
      return gerbang(request, response, adaSesi);
    }
  } catch {
    // Gangguan: ditangani di bawah.
  }
  tandaiSupabaseOffline();
  return saatGangguan(request, asal);
}

export const config = {
  matcher: ["/((?!api/cron|_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|ikon|contoh|pola|offline).*)"],
};
