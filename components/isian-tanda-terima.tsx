"use client";

import { kompresGambar } from "@/lib/foto";
import { supabaseBrowser } from "@/lib/supabase/browser";

export const PESAN_FOTO_GAGAL = "Foto perangkat gagal diunggah. Data pekerjaan tetap tersimpan, coba lampirkan lagi.";

type Awal = { merek_tipe?: string | null; nomor_seri?: string | null; kelengkapan?: string | null; kondisi_awal?: string | null };

/** Isian tanda terima servis; dipakai di form pekerjaan baru dan form ubah. */
export function IsianTandaTerima({ awal = {}, ringkas = false }: { awal?: Awal; ringkas?: boolean }) {
  const kelasInput = ringkas ? "input min-h-10 text-sm" : "input";
  const kelasLabel = ringkas ? "label text-xs" : "label";
  const isian = (nama: keyof Awal, label: string, placeholder: string) => (
    <label className="block">
      <span className={kelasLabel}>{label}</span>
      <input name={nama} type="text" maxLength={200} defaultValue={awal[nama] ?? ""} placeholder={placeholder} className={kelasInput} />
    </label>
  );
  return (
    <fieldset className="space-y-2.5 rounded-xl bg-latar p-3 ring-1 ring-brand/10">
      <legend className="px-1 text-xs font-semibold tracking-wide text-brand uppercase">Tanda terima (opsional)</legend>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {isian("merek_tipe", "Merek/tipe", "LG 32LM550")}
        {isian("nomor_seri", "No. seri/IMEI", "SN atau IMEI")}
        {isian("kelengkapan", "Kelengkapan", "Remote, kabel power")}
        {isian("kondisi_awal", "Kondisi awal", "Lecet di pojok kiri bawah")}
      </div>
      <label className="block">
        <span className={kelasLabel}>Foto perangkat</span>
        <input name="foto_file" type="file" accept="image/*" capture="environment" className="block w-full text-sm text-slate-700 file:mr-3 file:min-h-10 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:font-semibold file:text-brand" />
      </label>
    </fieldset>
  );
}

/**
 * Mengganti field file `foto_file` dengan path Storage `foto_perangkat`.
 * Mengembalikan false bila unggah gagal; form tetap dikirim tanpa foto (spec tanda-terima-servis).
 */
export async function siapkanFotoPerangkat(fd: FormData): Promise<boolean> {
  const file = fd.get("foto_file");
  fd.delete("foto_file");
  if (!(file instanceof File) || file.size === 0) return true;
  try {
    const foto = await kompresGambar(file);
    const sb = supabaseBrowser();
    const { data } = await sb.auth.getUser();
    if (!data.user) return false;
    const path = `${data.user.id}/perangkat/${crypto.randomUUID()}.jpg`;
    const { error } = await sb.storage.from("struk").upload(path, foto, { contentType: "image/jpeg" });
    if (error) return false;
    fd.set("foto_perangkat", path);
    return true;
  } catch {
    return false;
  }
}
