"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Ikon } from "@/components/ikon";

const KUNCI_NANTI = "servismate-ajakan-akun-nanti";

/** Banner tetap di Beranda bagi pengguna tanpa akun (spec akun-pengguna). */
export function BannerAkun() {
  return (
    <Link
      href="/akun"
      className="kartu flex items-center justify-between gap-3 py-3 ring-1 ring-kuning/60 hover:bg-brand-50"
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-kuning/20 text-brand">
          <Ikon nama="peringatan" className="h-5 w-5" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-bold text-brand">Data kamu belum aman</span>
          <span className="block text-xs text-slate-600">Buat akun supaya data tidak hilang saat ganti HP.</span>
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-brand">
        Buat akun
        <Ikon nama="kanan" className="h-4 w-4" />
      </span>
    </Link>
  );
}

/** Popup ajakan register, paling banyak sekali per sesi browser (design §6). */
export function PopupAkun() {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (sessionStorage.getItem(KUNCI_NANTI)) return;
    ref.current?.showModal();
  }, []);

  function nanti() {
    sessionStorage.setItem(KUNCI_NANTI, "1");
    ref.current?.close();
  }

  return (
    <dialog
      ref={ref}
      onCancel={nanti}
      aria-labelledby="judul-ajakan-akun"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-5 text-slate-800 shadow-xl backdrop:bg-slate-900/50"
    >
      <div className="space-y-4">
        <span className="pola-gelap grid h-11 w-11 place-items-center rounded-xl text-kuning">
          <Ikon nama="garansi" className="h-6 w-6" />
        </span>
        <div className="space-y-1">
          <h2 id="judul-ajakan-akun" className="font-display text-lg font-bold text-brand">
            Amankan data kamu
          </h2>
          <p className="text-sm text-slate-600">
            Catatan servis dan uangmu saat ini hanya tersimpan di HP ini. Buat akun supaya tidak hilang dan bisa dibuka di HP lain.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Link href="/akun" onClick={nanti} className="tombol-utama min-h-11 text-sm">
            Buat akun sekarang
          </Link>
          <button type="button" onClick={nanti} className="tombol-garis min-h-11 text-sm">
            Nanti saja
          </button>
        </div>
      </div>
    </dialog>
  );
}
