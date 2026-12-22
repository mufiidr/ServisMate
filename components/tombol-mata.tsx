"use client";

import { useEffect, useRef } from "react";
import { Ikon } from "@/components/ikon";

const KUNCI = "servismate:sembunyikan-saldo";

/**
 * Tombol mata kartu saldo (spec beranda-peringatan: Sembunyikan nominal saldo).
 * Menyetel data-sembunyi pada [data-saldo] terdekat; nominal disembunyikan lewat CSS
 * sehingga kartu tetap server component. Pilihan diingat di localStorage bila tersedia.
 */
export function TombolMata() {
  const ref = useRef<HTMLButtonElement>(null);

  const terapkan = (tutup: boolean) => {
    ref.current?.closest("[data-saldo]")?.setAttribute("data-sembunyi", String(tutup));
    ref.current?.setAttribute("aria-pressed", String(tutup));
  };

  useEffect(() => {
    try {
      terapkan(localStorage.getItem(KUNCI) === "1");
    } catch {
      // storage diblokir: nominal tetap tampil
    }
  }, []);

  return (
    <button
      ref={ref}
      type="button"
      aria-pressed="false"
      aria-label="Sembunyikan nominal"
      onClick={() => {
        const tutup = ref.current?.getAttribute("aria-pressed") !== "true";
        terapkan(tutup);
        try {
          localStorage.setItem(KUNCI, tutup ? "1" : "0");
        } catch {
          // abaikan: pilihan hanya berlaku sampai halaman dimuat ulang
        }
      }}
      className="grid h-11 w-11 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-kuning focus-visible:outline-none"
    >
      <Ikon nama="mata" className="h-5 w-5 group-data-[sembunyi=true]:hidden" />
      <Ikon nama="mataTutup" className="hidden h-5 w-5 group-data-[sembunyi=true]:block" />
    </button>
  );
}
