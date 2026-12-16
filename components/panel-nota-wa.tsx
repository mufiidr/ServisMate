"use client";

import { useState } from "react";
import { Ikon } from "@/components/ikon";
import { notaTersedia, teksNota as susunNota, urlWa as buatUrlWa, type DataNota } from "@/lib/domain/pesan-pelanggan";

type Props = DataNota & { noHp: string | null };

export function PanelNotaWa({ noHp, ...data }: Props) {
  const tersedia = notaTersedia(data.status);
  const [terbuka, setTerbuka] = useState(tersedia);
  const [tersalin, setTersalin] = useState(false);

  const lunas = data.status === "dibayar";
  const teksNota = susunNota(data);
  const urlWa = buatUrlWa(noHp, teksNota);

  async function salin() {
    try {
      await navigator.clipboard.writeText(teksNota);
      setTersalin(true);
      setTimeout(() => setTersalin(false), 2000);
    } catch {
      // Abaikan jika clipboard diblokir browser
    }
  }

  return (
    <section aria-label="Nota tagihan WhatsApp" className="kartu space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
            <Ikon nama="whatsapp" className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-brand">Nota Tagihan WhatsApp</h2>
            <p className="text-xs text-slate-500">
              {!tersedia ? "Nota tersedia setelah pekerjaan siap diambil." : lunas ? "Tanda lunas siap dikirim" : "Siap ditagihkan ke pelanggan"}
            </p>
          </div>
        </div>
        {tersedia && (
          <button type="button" onClick={() => setTerbuka((v) => !v)} className="tombol-garis min-h-9 px-3 text-xs">
            {terbuka ? "Tutup" : "Buat Nota"}
          </button>
        )}
      </div>

      {tersedia && terbuka && (
        <div className="space-y-3">
          <pre className="whitespace-pre-wrap rounded-xl bg-latar p-3 font-sans text-xs leading-relaxed text-slate-700 ring-1 ring-brand/10">
            {teksNota}
          </pre>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => void salin()} className="tombol-garis text-sm">
              <Ikon nama={tersalin ? "cek" : "salin"} className="h-4 w-4" />
              {tersalin ? "Tersalin!" : "Salin Nota"}
            </button>
            <a
              href={urlWa}
              target="_blank"
              rel="noopener noreferrer"
              className="tombol bg-emerald-600 text-sm text-white shadow-sm hover:bg-emerald-700"
            >
              <Ikon nama="whatsapp" className="h-4 w-4" />
              Kirim ke WA
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
