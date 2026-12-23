"use client";

import { Kosong } from "@/components/kosong";

/** Data gagal dibaca atau halaman rusak (spec sesi-dan-navigasi: Pesan saat data tidak bisa dibaca). */
export default function Galat() {
  return (
    <div role="alert">
      <Kosong ikon="peringatan" judul="Layanan sedang gangguan">
        <p className="text-sm text-slate-600">Catatanmu yang sudah tersimpan tetap aman. Coba lagi sebentar.</p>
        {/* Muat ulang penuh, supaya pengguna melihat sesuatu terjadi walau masih gagal. */}
        <button type="button" onClick={() => location.reload()} className="tombol-utama w-full sm:w-auto">
          Coba Lagi
        </button>
      </Kosong>
    </div>
  );
}
