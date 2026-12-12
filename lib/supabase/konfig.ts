/**
 * Nama cookie sesi dikunci: bawaan Supabase menurunkannya dari host URL, padahal di Docker
 * server memakai host internal (SUPABASE_URL_INTERNAL) sedangkan browser memakai URL publik.
 */
export const OPSI_COOKIE = { name: "sb-servismate-auth-token" };

export const KUNCI_PUBLIK = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/** URL Supabase untuk kode server. Di container: http://host.docker.internal:54321. */
export const urlServer = () => process.env.SUPABASE_URL_INTERNAL || process.env.NEXT_PUBLIC_SUPABASE_URL!;
