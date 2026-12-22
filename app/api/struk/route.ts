import { COOKIE_SESI_LOKAL, modeLokal, USER_LOKAL_DEFAULT } from "@/lib/supabase/konfig";
import { ambilStorageLokal } from "@/lib/supabase/mock";
import { cookies } from "next/headers";

/** Mode lokal saja: di luar itu foto harus masuk ke Supabase Storage, bukan memori. */
export async function POST(request: Request) {
  if (!modeLokal()) return Response.json({ error: "Tidak tersedia" }, { status: 404 });
  const form = await request.formData().catch(() => null);
  const path = form?.get("path");
  const file = form?.get("file");
  const contentType = form?.get("contentType");
  if (typeof path !== "string" || !(file instanceof Blob)) {
    return Response.json({ error: "Data tidak valid" }, { status: 400 });
  }
  const store = await cookies();
  const userId = store.get(COOKIE_SESI_LOKAL)?.value || USER_LOKAL_DEFAULT;
  if (!path.startsWith(`${userId}/`)) {
    return Response.json({ error: "Akses ditolak" }, { status: 403 });
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = typeof contentType === "string" && contentType ? contentType : file.type || "image/jpeg";
  ambilStorageLokal().set(path, { bytes, mime });
  return Response.json({ ok: true, path });
}

/** Mode lokal: menyajikan foto milik sesi ini (pengganti signed URL Supabase). */
export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get("path") ?? "";
  const store = await cookies();
  const userId = store.get(COOKIE_SESI_LOKAL)?.value || USER_LOKAL_DEFAULT;
  const entry = path.startsWith(`${userId}/`) ? ambilStorageLokal().get(path) : undefined;
  if (!entry) return Response.json({ error: "Akses ditolak" }, { status: 403 });
  return new Response(entry.bytes as BodyInit, { headers: { "Content-Type": entry.mime, "Cache-Control": "private, max-age=3600" } });
}
