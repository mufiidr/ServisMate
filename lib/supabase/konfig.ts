/**
 * Nama cookie sesi dikunci: bawaan Supabase menurunkannya dari host URL, padahal di Docker
 * server memakai host internal (SUPABASE_URL_INTERNAL) sedangkan browser memakai URL publik.
 */
export const OPSI_COOKIE = { name: "sb-servismate-auth-token" };

export const COOKIE_SESI_LOKAL = "servismate-local-uid";
export const USER_LOKAL_DEFAULT = "local-user-0000-0000-000000000001";

export const KUNCI_PUBLIK = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** URL Supabase untuk kode server. Di container: http://host.docker.internal:54321. */
export const urlServer = () => process.env.SUPABASE_URL_INTERNAL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";

/** True hanya jika env Supabase publik tersedia (jika kosong, aplikasi memakai penyimpanan memori lokal). */
export const supabaseTersedia = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

export const adalahUrlLokal = (url: string) =>
  /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|host\.docker\.internal)(:\d+)?(\/|$)/i.test(url);

/** Dijalankan tanpa Supabase sungguhan (env kosong atau URL lokal); beda dengan Supabase yang sedang gangguan. */
export const modeLokal = () => !supabaseTersedia() || !urlServer() || adalahUrlLokal(urlServer());

export const opsiCookieLokal = (https: boolean) =>
  ({ path: "/", httpOnly: false, sameSite: https ? "none" : "lax", secure: https }) as const;

/** True bila memang tidak ada sesi sah. Gangguan jaringan, 429, dan 5xx bukan berarti sesi hilang. */
export const sesiHilang = (error: { status?: number } | null | undefined) =>
  !error || (error.status !== undefined && error.status >= 400 && error.status < 500 && error.status !== 429);

const JEDA_OFFLINE_MS = 30_000;
const g = globalThis as typeof globalThis & { __servismateSupabaseGagal?: { url: string; sejak: number } };

/** Beralih ke cadangan lokal sebentar, lalu Supabase dicoba lagi. */
export function tandaiSupabaseOffline() {
  const url = urlServer();
  if (url) g.__servismateSupabaseGagal = { url, sejak: Date.now() };
}

export function supabaseAktif(): boolean {
  if (modeLokal()) return false;
  const gagal = g.__servismateSupabaseGagal;
  return !gagal || gagal.url !== urlServer() || Date.now() - gagal.sejak > JEDA_OFFLINE_MS;
}
