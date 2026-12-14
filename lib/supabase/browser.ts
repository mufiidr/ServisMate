import { createBrowserClient } from "@supabase/ssr";
<<<<<<< HEAD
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
  if (!supabaseTersedia() || adalahUrlLokal(pubUrl) || ambilCookieLokal()) {
    return createMockBrowserClient();
  }
  const client = createBrowserClient(pubUrl, KUNCI_PUBLIK, {
    cookieOptions: OPSI_COOKIE,
  });
  const mock = createMockBrowserClient();
  return {
    auth: {
      async getUser() {
        try {
          const res = await client.auth.getUser();
          if (res.data.user) return res;
          const anon = await client.auth.signInAnonymously();
          if (anon.data.user) return { data: { user: anon.data.user }, error: null };
        } catch {
          // Abaikan dan gunakan sesi lokal
        }
        return mock.auth.getUser();
      },
    },
    storage: {
      from(bucket: string) {
        const realBucket = client.storage.from(bucket);
        const mockBucket = mock.storage.from(bucket);
        return {
          async upload(path: string, file: Blob, options?: { contentType?: string }) {
            try {
              const { data } = await client.auth.getUser();
              if (data.user) {
                const uploaded = await realBucket.upload(path, file, options);
                if (!uploaded.error) return uploaded;
              }
            } catch {
              // Fallback ke penyimpanan lokal
            }
            return mockBucket.upload(path, file, options);
          },
        };
      },
    },
  } as unknown as ReturnType<typeof createBrowserClient>;
=======
import { KUNCI_PUBLIK, OPSI_COOKIE } from "./konfig";

export function supabaseBrowser() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, KUNCI_PUBLIK, { cookieOptions: OPSI_COOKIE });
>>>>>>> 8e5e9697814c991b961e7efe1bcb2b6e3d7d8393
}
