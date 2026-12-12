import { createBrowserClient } from "@supabase/ssr";
import { KUNCI_PUBLIK, OPSI_COOKIE } from "./konfig";

export function supabaseBrowser() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, KUNCI_PUBLIK, { cookieOptions: OPSI_COOKIE });
}
