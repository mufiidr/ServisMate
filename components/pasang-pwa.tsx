"use client";

import { useState } from "react";
import { Ikon } from "@/components/ikon";
import { pasangAplikasi, useBisaPasang, useTerpasang } from "@/components/prompt-pasang";

const PANDUAN = [
  { perangkat: "HP atau tablet Android", langkah: "Buka di Chrome, ketuk menu ⋮ di kanan atas, lalu pilih “Tambahkan ke layar utama” atau “Instal aplikasi”." },
  { perangkat: "iPhone atau iPad", langkah: "Buka di Safari, ketuk ikon Bagikan, lalu pilih “Tambah ke Layar Utama”." },
  { perangkat: "Laptop atau komputer", langkah: "Buka di Chrome atau Edge, lalu klik ikon instal di ujung kanan kolom alamat." },
  { perangkat: "Mac dengan Safari", langkah: "Buka menu File, lalu pilih “Tambahkan ke Dock”." },
];

/** `ringkas` (Beranda): kartu hilang setelah aplikasi terpasang. */
export function PasangPwa({ ringkas = false }: { ringkas?: boolean }) {
  const [buka, setBuka] = useState(false);
  const terpasang = useTerpasang();
  const bisaPasang = useBisaPasang();

  if (ringkas && terpasang) return null;

  return (
    <section className="kartu space-y-3" aria-label="Pasang ServisMate">
      <div className="flex flex-wrap items-center justify-between gap-3">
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
          <button type="button" onClick={() => setBuka(!buka)} aria-expanded={buka} className="tombol-garis min-h-11 px-3 text-xs">
            {buka ? "Tutup" : "Panduan"}
          </button>
        </div>
      </div>
      {buka && (
        <dl className="space-y-2 rounded-xl bg-latar p-3 text-xs text-slate-700 ring-1 ring-brand/10">
          {PANDUAN.map((p) => (
            <div key={p.perangkat}>
              <dt className="font-bold">{p.perangkat}</dt>
              <dd>{p.langkah}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
