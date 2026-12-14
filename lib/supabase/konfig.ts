/**
 * Nama cookie sesi dikunci: bawaan Supabase menurunkannya dari host URL, padahal di Docker
 * server memakai host internal (SUPABASE_URL_INTERNAL) sedangkan browser memakai URL publik.
 */
export const OPSI_COOKIE = { name: "sb-servismate-auth-token" };

<<<<<<< HEAD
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

const g = globalThis as typeof globalThis & { __servismateSupabaseFailedUrl?: string };

export function tandaiSupabaseOffline() {
  const url = urlServer();
  if (url) g.__servismateSupabaseFailedUrl = url;
}

export function supabaseAktif(): boolean {
  if (!supabaseTersedia()) return false;
  const url = urlServer();
  if (!url || adalahUrlLokal(url)) return false;
  return g.__servismateSupabaseFailedUrl !== url;
}
=======
export const KUNCI_PUBLIK = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/** URL Supabase untuk kode server. Di container: http://host.docker.internal:54321. */
export const urlServer = () => process.env.SUPABASE_URL_INTERNAL || process.env.NEXT_PUBLIC_SUPABASE_URL!;
>>>>>>> 8e5e9697814c991b961e7efe1bcb2b6e3d7d8393
