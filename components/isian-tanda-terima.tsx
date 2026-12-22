"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Ikon } from "@/components/ikon";
import { kompresGambar } from "@/lib/foto";
import { supabaseBrowser } from "@/lib/supabase/browser";

export const PESAN_FOTO_GAGAL = "Foto perangkat gagal diunggah. Data pekerjaan tetap tersimpan, coba lampirkan lagi.";

type Awal = { merek_tipe?: string | null; nomor_seri?: string | null; kelengkapan?: string | null; kondisi_awal?: string | null };

/** Isian tanda terima servis; dipakai di form pekerjaan baru dan form ubah (spec tanda-terima-servis). */
export function IsianTandaTerima({ awal = {}, ringkas = false }: { awal?: Awal; ringkas?: boolean }) {
  const [pratinjau, setPratinjau] = useState<string | null>(null);
  useEffect(() => () => { if (pratinjau) URL.revokeObjectURL(pratinjau); }, [pratinjau]);
  const kamera = useRef<HTMLInputElement>(null);
  const galeri = useRef<HTMLInputElement>(null);
  // Hanya satu sumber yang berlaku: pilihan baru mengosongkan input lainnya.
  const pilihFoto = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    const lain = e.target === kamera.current ? galeri.current : kamera.current;
    if (f && lain) lain.value = "";
    setPratinjau(f ? URL.createObjectURL(f) : null);
  };
  const kelasTombolFoto = "tombol-garis min-h-11 cursor-pointer px-4 text-sm focus-within:ring-4 focus-within:ring-brand/10";
  const kelasInput = ringkas ? "input min-h-11 text-sm" : "input";
  const kelasLabel = ringkas ? "label text-xs" : "label";
  const isian = (nama: keyof Awal, label: string, placeholder?: string, keterangan?: string) => (
    <label className="block">
      <span className={kelasLabel}>{label}</span>
      <input name={nama} type="text" maxLength={200} defaultValue={awal[nama] ?? ""} placeholder={placeholder} className={kelasInput} />
      {keterangan && <span className="mt-1 block text-xs text-slate-500">{keterangan}</span>}
    </label>
  );
  return (
    <section aria-labelledby="judul-tanda-terima" className="space-y-3 border-t border-slate-200 pt-4">
      <div>
        <h2 id="judul-tanda-terima" className="judul-bagian">Tanda Terima</h2>
        <p className="mt-1 text-xs text-slate-500">Opsional. Dicetak di tanda terima untuk pelanggan.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {isian("merek_tipe", "Merek & Tipe", "Contoh: LG 32LM550")}
        {isian("nomor_seri", "Nomor Seri/IMEI", undefined, "Untuk HP, tekan *#06# untuk melihat IMEI.")}
        {isian("kelengkapan", "Kelengkapan Barang", "Contoh: Remote, kabel power")}
        {isian("kondisi_awal", "Kondisi Fisik Awal", "Contoh: Lecet di pojok kiri bawah")}
      </div>
      <div>
        <span className={kelasLabel}>Foto Kondisi Barang</span>
        <div className="flex flex-wrap items-center gap-3">
          {pratinjau && (
            // eslint-disable-next-line @next/next/no-img-element -- pratinjau blob lokal, bukan aset yang dioptimasi
            <img src={pratinjau} alt="Pratinjau foto kondisi barang" className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-brand/15" />
          )}
          <label className={kelasTombolFoto}>
            <Ikon nama="kamera" className="h-4 w-4" /> Ambil Foto
            <input ref={kamera} name="foto_file" type="file" accept="image/*" capture="environment" className="sr-only" onChange={pilihFoto} />
          </label>
          <label className={kelasTombolFoto}>
            <Ikon nama="gambar" className="h-4 w-4" /> Dari Galeri
            <input ref={galeri} name="foto_file" type="file" accept="image/*" className="sr-only" onChange={pilihFoto} />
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
  const file = fd.getAll("foto_file").find((f): f is File => f instanceof File && f.size > 0);
  fd.delete("foto_file");
  if (!file) return true;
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
