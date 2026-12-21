"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { masukGoogle, tautkanGoogle } from "@/app/atur/aksi-akun";
import { Ikon } from "@/components/ikon";
import type { StatusAkun } from "@/lib/data";

export const PESAN_AKUN: Record<string, string> = {
  gagal: "Gagal menautkan akun. Coba lagi.",
  "sudah-dipakai": 'Akun Google ini sudah tersimpan dengan data lain. Pakai "Masuk dengan Google" untuk membukanya.',
};

function TombolKirim({ children, className }: { children: string; className: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${className} min-h-11 px-4 text-sm disabled:opacity-60`}>
      {pending ? "Membuka Google…" : children}
    </button>
  );
}

/** Kartu "Amankan data kamu" di halaman Atur (spec akun-pengguna). */
export function PanelAkun({ status, kode }: { status: StatusAkun; kode?: string }) {
  const [konfirmasiMasuk, setKonfirmasiMasuk] = useState(false);
  const pesan = kode ? PESAN_AKUN[kode] : undefined;

  if (!status.anonim) {
    return (
      <section className="kartu flex items-center gap-2.5" aria-label="Status akun">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
          <Ikon nama="cek" className="h-5 w-5" />
        </span>
        <p className="min-w-0 break-words text-sm text-slate-700">
          Data kamu tersimpan di akun <strong className="text-brand">{status.email ?? "Google"}</strong>
        </p>
      </section>
    );
  }

  return (
    <section className="kartu space-y-3" aria-label="Amankan data kamu">
      <div className="flex items-start gap-2.5">
        <span className="pola-gelap grid h-9 w-9 shrink-0 place-items-center rounded-xl text-kuning">
          <Ikon nama="garansi" className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-display text-sm font-bold text-brand">Amankan data kamu</h2>
          <p className="text-xs text-slate-600">
            Data kamu saat ini hanya tersimpan di HP ini. Tautkan ke akun Google supaya tidak hilang dan bisa dibuka di HP lain.
          </p>
        </div>
      </div>

      {pesan && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700 ring-1 ring-red-200">
          {pesan}
        </p>
      )}

      {konfirmasiMasuk ? (
        <div className="space-y-2 rounded-xl bg-latar p-3 ring-1 ring-brand/10">
          <p className="text-xs text-slate-700">Catatan yang dibuat di HP ini sebelum masuk tidak akan ikut pindah. Lanjutkan?</p>
          <div className="flex flex-wrap gap-2">
            <form action={masukGoogle}>
              <TombolKirim className="tombol-utama">Lanjut masuk</TombolKirim>
            </form>
            <button type="button" onClick={() => setKonfirmasiMasuk(false)} className="tombol-garis min-h-11 px-4 text-sm">
              Batal
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <form action={tautkanGoogle}>
            <TombolKirim className="tombol-utama">Tautkan akun Google</TombolKirim>
          </form>
          <button
            type="button"
            onClick={() => setKonfirmasiMasuk(true)}
            className="min-h-11 text-left text-xs font-semibold text-brand underline underline-offset-2"
          >
            Sudah punya akun? Masuk dengan Google
          </button>
        </div>
      )}
    </section>
  );
}
