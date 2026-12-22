"use client";

import { useEffect, useState } from "react";
import { Ikon } from "@/components/ikon";
import { kompresGambar } from "@/lib/foto";
import { supabaseBrowser } from "@/lib/supabase/browser";

export const PESAN_FOTO_GAGAL = "Foto perangkat gagal diunggah. Data pekerjaan tetap tersimpan, coba lampirkan lagi.";

type Awal = { merek_tipe?: string | null; nomor_seri?: string | null; kelengkapan?: string | null; kondisi_awal?: string | null };

/** Isian tanda terima servis; dipakai di form pekerjaan baru dan form ubah (spec tanda-terima-servis). */
export function IsianTandaTerima({ awal = {}, ringkas = false }: { awal?: Awal; ringkas?: boolean }) {
  const [pratinjau, setPratinjau] = useState<string | null>(null);
  useEffect(() => () => { if (pratinjau) URL.revokeObjectURL(pratinjau); }, [pratinjau]);
  const kelasInput = ringkas ? "input min-h-11 text-sm" : "input";
  const kelasLabel = ringkas ? "label text-xs" : "label";
  const isian = (nama: keyof Awal, label: string, placeholder: string) => (
    <label className="block">
      <span className={kelasLabel}>{label}</span>
      <input name={nama} type="text" maxLength={200} defaultValue={awal[nama] ?? ""} placeholder={placeholder} className={kelasInput} />
    </label>
  );
  return (
    <section aria-labelledby="judul-tanda-terima" className="space-y-3 border-t border-slate-200 pt-4">
      <div>
        <h2 id="judul-tanda-terima" className="judul-bagian">Tanda Terima</h2>
        <p className="mt-1 text-xs text-slate-500">Dicetak di tanda terima untuk pelanggan.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {isian("merek_tipe", "Merek & Tipe", "LG 32LM550")}
        {isian("nomor_seri", "Nomor Seri/IMEI", "SN atau IMEI")}
        {isian("kelengkapan", "Kelengkapan Barang", "Remote, kabel power")}
        {isian("kondisi_awal", "Kondisi Fisik Awal", "Lecet di pojok kiri bawah")}
      </div>
      <div>
        <span className={kelasLabel}>Foto Kondisi Barang</span>
        <div className="flex items-center gap-3">
          {pratinjau && (
            // eslint-disable-next-line @next/next/no-img-element -- pratinjau blob lokal, bukan aset yang dioptimasi
            <img src={pratinjau} alt="Pratinjau foto kondisi barang" className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-brand/15" />
          )}
          <label className="tombol-garis min-h-11 cursor-pointer px-4 text-sm focus-within:ring-4 focus-within:ring-brand/10">
            <Ikon nama="kamera" className="h-4 w-4" />
            {pratinjau ? "Ganti foto" : "Ambil atau pilih foto"}
            <input
              name="foto_file"
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                setPratinjau(f ? URL.createObjectURL(f) : null);
              }}
            />
          </label>
        </div>
      </div>
    </section>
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
