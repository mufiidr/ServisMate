import { COOKIE_SESI_LOKAL, USER_LOKAL_DEFAULT } from "@/lib/supabase/konfig";
import { ambilStorageLokal } from "@/lib/supabase/mock";
import { cookies } from "next/headers";

export async function POST(request: Request) {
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
