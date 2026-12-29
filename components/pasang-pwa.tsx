"use client";

import Link from "next/link";
import { Ikon } from "@/components/ikon";
import { pasangAplikasi, useBisaPasang, useTerpasang } from "@/components/prompt-pasang";

export function PasangPwa() {
  const terpasang = useTerpasang();
  const bisaPasang = useBisaPasang();

  return (
    <section className="kartu flex flex-wrap items-center justify-between gap-3" aria-label="Pasang ServisMate">
      <div className="flex min-w-0 flex-1 basis-44 items-center gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
          <Ikon nama="unduh" className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-sm font-bold text-brand">Pasang ServisMate</h2>
          <p className="text-xs text-slate-600">
            {terpasang ? "Sudah terpasang di perangkat ini." : "Di HP, tablet, atau laptop, langsung dari browser."}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        {bisaPasang && (
          <button type="button" onClick={() => void pasangAplikasi()} className="tombol-aksen min-h-11 px-3 text-xs">
            Pasang
          </button>
        )}
        <Link href="/atur/pasang" className="tombol-garis min-h-11 px-3 text-xs">
          Panduan
        </Link>
      </div>
    </section>
  );
}
