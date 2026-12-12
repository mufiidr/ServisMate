import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { KUNCI_PUBLIK, OPSI_COOKIE, urlServer } from "./konfig";

export async function supabaseServer() {
  // Auth Supabase membaca jam (Date.now); tandai sebagai IO agar tidak ikut prerender.
  await io();
  const store = await cookies();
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

/** Client + id pengguna. Sesi selalu dibuat oleh proxy.ts, jadi tidak adanya user = error konfigurasi. */
export async function denganPengguna() {
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || !userId) throw new Error("Sesi tidak ditemukan. Muat ulang halaman.");
  return { supabase, userId };
}
