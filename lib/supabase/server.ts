import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
<<<<<<< HEAD
import {
  COOKIE_SESI_LOKAL,
  KUNCI_PUBLIK,
  OPSI_COOKIE,
  supabaseAktif,
  tandaiSupabaseOffline,
  urlServer,
  USER_LOKAL_DEFAULT,
} from "./konfig";
import { createMockSupabaseServer } from "./mock";
=======
import { KUNCI_PUBLIK, OPSI_COOKIE, urlServer } from "./konfig";
>>>>>>> 8e5e9697814c991b961e7efe1bcb2b6e3d7d8393

export async function supabaseServer() {
  // Auth Supabase membaca jam (Date.now); tandai sebagai IO agar tidak ikut prerender.
  await io();
  const store = await cookies();
<<<<<<< HEAD
  if (!supabaseAktif()) {
    const userId = store.get(COOKIE_SESI_LOKAL)?.value || USER_LOKAL_DEFAULT;
    return createMockSupabaseServer(userId) as unknown as ReturnType<typeof createServerClient>;
  }
=======
>>>>>>> 8e5e9697814c991b961e7efe1bcb2b6e3d7d8393
  return createServerClient(urlServer(), KUNCI_PUBLIK, {
    cookieOptions: OPSI_COOKIE,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Dipanggil dari Server Component: cookie disegarkan oleh proxy.ts.
        }
      },
    },
  });
}

<<<<<<< HEAD
/** Client + id pengguna. Mencoba sesi Supabase dulu, lalu sign-in anonim, dan fallback lokal jika gagal. */
export async function denganPengguna() {
  const supabase = await supabaseServer();
  const store = await cookies();
  const fallbackUserId = store.get(COOKIE_SESI_LOKAL)?.value || USER_LOKAL_DEFAULT;

  if (!supabaseAktif()) {
    return {
      supabase,
      userId: fallbackUserId,
    };
  }
  try {
    const { data, error } = await supabase.auth.getClaims();
    const userId = data?.claims?.sub;
    if (!error && userId) return { supabase, userId };

    const { data: anon, error: anonErr } = await supabase.auth.signInAnonymously();
    if (!anonErr && anon.user?.id) {
      return { supabase, userId: anon.user.id };
    }
    tandaiSupabaseOffline();
  } catch {
    tandaiSupabaseOffline();
  }

  return {
    supabase: createMockSupabaseServer(fallbackUserId) as unknown as ReturnType<typeof createServerClient>,
    userId: fallbackUserId,
  };
=======
/** Client + id pengguna. Sesi selalu dibuat oleh proxy.ts, jadi tidak adanya user = error konfigurasi. */
export async function denganPengguna() {
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || !userId) throw new Error("Sesi tidak ditemukan. Muat ulang halaman.");
  return { supabase, userId };
>>>>>>> 8e5e9697814c991b961e7efe1bcb2b6e3d7d8393
}
