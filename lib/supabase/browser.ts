import { createBrowserClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import {
  adalahUrlLokal,
  COOKIE_SESI_LOKAL,
  KUNCI_PUBLIK,
  OPSI_COOKIE,
  supabaseTersedia,
  USER_LOKAL_DEFAULT,
} from "./konfig";

function ambilCookieLokal(): string | null {
  if (typeof document !== "undefined") {
    const match = document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${COOKIE_SESI_LOKAL}=`));
    if (match) return decodeURIComponent(match.slice(COOKIE_SESI_LOKAL.length + 1)) || null;
  }
  return null;
}

function createMockBrowserClient() {
  return {
    auth: {
      async getUser() {
        return { data: { user: { id: ambilCookieLokal() || USER_LOKAL_DEFAULT } }, error: null };
      },
    },
    storage: {
      from() {
        return {
          async upload(path: string, file: Blob, options?: { contentType?: string }) {
            const form = new FormData();
            form.append("path", path);
            form.append("file", file, "struk.jpg");
            if (options?.contentType) form.append("contentType", options.contentType);
            const res = await fetch("/api/struk", { method: "POST", body: form });
            if (!res.ok) return { data: null, error: { message: "Gagal mengunggah foto." } };
            return { data: { path }, error: null };
          },
        };
      },
    },
  } as unknown as ReturnType<typeof createBrowserClient>;
}

export function supabaseBrowser() {
  const pubUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  if (!supabaseTersedia() || adalahUrlLokal(pubUrl)) return createMockBrowserClient();
  return createBrowserClient(pubUrl, KUNCI_PUBLIK, {
    cookieOptions: OPSI_COOKIE,
    cookies: {
      getAll: () => parseCookieHeader(document.cookie).map(({ name, value }) => ({ name, value: value ?? "" })),
      setAll: (list) => {
        // Sama seperti server.ts: auth-js membuang sesi pada 429, dan sesi tamu yang terhapus tidak bisa dipulihkan.
        if (list.every(({ value }) => !value)) return;
        list.forEach(({ name, value, options }) => {
          document.cookie = serializeCookieHeader(name, value, options);
        });
      },
    },
  });
}
