"use client";

import { useState } from "react";
import { Ikon } from "@/components/ikon";
import { rupiah, tanggalId } from "@/lib/domain/uang";

type Props = {
  pelanggan: string;
  noHp: string | null;
  perangkat: string;
  kerusakan: string | null;
  status: "dikerjakan" | "selesai" | "dibayar";
  tarifJasa: number;
  garansiHingga: string | null;
  itemSparepart: { nama: string; subtotal: number }[];
};

function normalisasiWa(noHp: string | null): string {
  if (!noHp) return "";
  const digit = noHp.replace(/\D/g, "");
  if (!digit) return "";
  if (digit.startsWith("0")) return `62${digit.slice(1)}`;
  if (digit.startsWith("62")) return digit;
  return `62${digit}`;
}

export function PanelNotaWa({
  pelanggan,
  noHp,
  perangkat,
  kerusakan,
  status,
  tarifJasa,
  garansiHingga,
  itemSparepart,
}: Props) {
  const [terbuka, setTerbuka] = useState(status !== "dikerjakan");
  const [tersalin, setTersalin] = useState(false);

  const lunas = status === "dibayar";
  const rincianBaris =
    itemSparepart.length > 0
      ? itemSparepart.map((i) => `- ${i.nama}: ${rupiah(i.subtotal)}`).join("\n")
      : "- Tidak ada tambahan sparepart";

  const teksNota = [
    `*NOTA SERVIS ELEKTRONIK — ServisMate*`,
    `Pelanggan: ${pelanggan}`,
    `Perangkat: ${perangkat}${kerusakan ? ` (${kerusakan})` : ""}`,
    ``,
    `Rincian sparepart/biaya:`,
    rincianBaris,
    ``,
    `*Total Tagihan Jasa: ${rupiah(tarifJasa)}*`,
    `Status: ${lunas ? "LUNAS" : "Menunggu Pembayaran"}`,
    garansiHingga ? `Garansi servis berlaku s/d ${tanggalId(garansiHingga)}` : null,
    ``,
    `Terima kasih telah mempercayakan servis kepada kami.`,
  ]
    .filter((x) => x !== null)
    .join("\n");

  const nomorWa = normalisasiWa(noHp);
  const urlWa = `https://wa.me/${nomorWa}?text=${encodeURIComponent(teksNota)}`;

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
              {lunas ? "Tanda lunas siap dikirim" : "Siap ditagihkan ke pelanggan"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setTerbuka((v) => !v)}
          className="tombol-garis min-h-9 px-3 text-xs"
        >
          {terbuka ? "Tutup" : "Buat Nota"}
        </button>
      </div>

      {terbuka && (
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
