"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseAktif } from "@/lib/supabase/konfig";
import { supabaseServer } from "@/lib/supabase/server";

/** Memulai OAuth Google dari server; PKCE verifier disimpan di cookie oleh @supabase/ssr (design.md §3). */
async function keGoogle(cara: "tautkan" | "masuk"): Promise<never> {
  if (!supabaseAktif()) redirect("/atur?akun=gagal");
  const h = await headers();
  const origin = h.get("origin") ?? `https://${h.get("host")}`;
  const opsi = { provider: "google" as const, options: { redirectTo: `${origin}/auth/callback?next=/atur` } };
  const supabase = await supabaseServer();
  let url: string | null = null;
  try {
    const { data, error } =
      cara === "tautkan" ? await supabase.auth.linkIdentity(opsi) : await supabase.auth.signInWithOAuth(opsi);
    if (!error) url = data.url;
  } catch {
    // Ditangani di bawah sebagai gagal.
  }
  redirect(url ?? "/atur?akun=gagal");
}

/** Menautkan sesi anonim ke Google; user_id tetap sama sehingga data lama ikut. */
export async function tautkanGoogle() {
  await keGoogle("tautkan");
}

/** Masuk ke akun Google yang sudah tertaut; sesi anonim di perangkat ini ditinggalkan. */
export async function masukGoogle() {
  await keGoogle("masuk");
}
