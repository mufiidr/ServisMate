import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseAktif, urlServer } from "./konfig";
import { createMockSupabaseServer } from "./mock";

export const PESAN_KUNCI_ADMIN_KOSONG = "SUPABASE_SERVICE_ROLE_KEY belum diisi.";

/**
 * Client service role: melewati RLS, membaca data semua pengguna.
 * Hanya untuk tugas latar belakang yang sudah dijaga CRON_SECRET (spec ringkasan-mingguan).
 */
export function supabaseAdmin() {
  if (!supabaseAktif()) return createMockSupabaseServer(null) as unknown as ReturnType<typeof createClient>;
  const kunci = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!kunci) throw new Error(PESAN_KUNCI_ADMIN_KOSONG);
  return createClient(urlServer(), kunci, { auth: { persistSession: false, autoRefreshToken: false } });
}
