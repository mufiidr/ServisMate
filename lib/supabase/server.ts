import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  COOKIE_SESI_LOKAL,
  KUNCI_PUBLIK,
  modeLokal,
  OPSI_COOKIE,
  sesiHilang,
  supabaseAktif,
  tandaiSupabaseOffline,
  urlServer,
  USER_LOKAL_DEFAULT,
} from "./konfig";
import { createMockSupabaseServer, klienGangguan } from "./mock";

type Klien = ReturnType<typeof createServerClient>;

export async function supabaseServer() {
  // Auth Supabase membaca jam (Date.now); tandai sebagai IO agar tidak ikut prerender.
  await io();
  const store = await cookies();
  if (modeLokal()) return createMockSupabaseServer(store.get(COOKIE_SESI_LOKAL)?.value || USER_LOKAL_DEFAULT) as unknown as Klien;
  if (!supabaseAktif()) return klienGangguan() as unknown as Klien;
  return createServerClient(urlServer(), KUNCI_PUBLIK, {
    cookieOptions: OPSI_COOKIE,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        // Semua nilai kosong = auth-js membuang sesi, yang juga terjadi pada 429. Hanya proxy.ts dan keluarAkun yang boleh menghapusnya.
        if (list.every(({ value }) => !value)) return;
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Dipanggil dari Server Component: cookie disegarkan oleh proxy.ts.
        }
      },
    },
  });
}

/** Client + id pengguna. Tanpa sesi → layar masuk; saat Supabase gangguan → `gangguan` dan klien kosong yang menolak penulisan. */
export async function denganPengguna() {
  const supabase = await supabaseServer();
  if (modeLokal()) {
    const userId = (await cookies()).get(COOKIE_SESI_LOKAL)?.value;
    if (!userId) redirect("/masuk");
    return { supabase, userId };
  }
  let hilang = false;
  if (supabaseAktif()) {
    try {
      const { data, error } = await supabase.auth.getClaims();
      const userId = data?.claims?.sub;
      if (!error && userId) return { supabase, userId };
      hilang = sesiHilang(error);
    } catch {
      // Gangguan: ditangani di bawah.
    }
    // Di luar try: redirect bekerja dengan melempar error.
    if (hilang) redirect("/masuk");
    tandaiSupabaseOffline();
  }
  return { supabase: klienGangguan() as unknown as Klien, userId: crypto.randomUUID() as string, gangguan: true };
}
