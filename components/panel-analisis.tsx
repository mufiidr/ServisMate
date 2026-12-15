"use client";

import { useState } from "react";
import { Ikon } from "@/components/ikon";

export type DataPekerjaanAnalisis = {
  id: string;
  pelanggan: string;
  perangkat: string;
  status: string;
  tarif_jasa: number;
  harga_sparepart: number;
  tanggal_masuk: string;
  tanggal_selesai: string | null;
  /** Tagihan yang belum dibayar (sudah dikurangi DP/cicilan). */
  sisa_tagihan: number;
};

export type DataTransaksiAnalisis = {
  tanggal: string;
  total: number;
  kategori: string;
  tipe: "masuk" | "keluar";
  job_id: string | null;
  menunggu_konfirmasi: boolean;
  toko?: string | null;
};

type Props = {
  pekerjaan: DataPekerjaanAnalisis[];
  transaksi: DataTransaksiAnalisis[];
  konteks?: string;
};

/** Memecah teks markdown bullet menjadi daftar baris bersih tanpa innerHTML. */
function pecahPoin(teks: string): string[] {
  const baris = teks
    .split(/\r?\n+/)
    .map((b) => b.trim().replace(/^([-*•]|\d+[.)])\s+/, ""))
    .filter(Boolean);
  return baris.slice(0, 3);
}

function TeksTebal({ teks }: { teks: string }) {
  const bagian = teks.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {bagian.map((b, idx) =>
        b.startsWith("**") && b.endsWith("**") && b.length > 4 ? (
          <strong key={idx} className="font-semibold text-slate-900">
            {b.slice(2, -2)}
          </strong>
        ) : (
          <span key={idx}>{b}</span>
        ),
      )}
    </>
  );
}

export function PanelAnalisis({ pekerjaan, transaksi, konteks }: Props) {
  const [memuat, setMemuat] = useState(false);
  const [hasil, setHasil] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  const adaData = pekerjaan.length > 0 || transaksi.length > 0;

  async function jalankan() {
    if (!adaData) {
      setGalat("Belum ada data pekerjaan atau transaksi untuk dianalisis.");
      setHasil(null);
      return;
    }

    setMemuat(true);
    setGalat(null);

    try {
      const res = await fetch("/api/analisis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pekerjaan, transaksi }),
      });
      const data = (await res.json().catch(() => null)) as { hasil?: string; error?: string } | null;
      if (!res.ok || !data?.hasil) {
        setGalat(data?.error || "Gagal menghasilkan analisis AI.");
        setHasil(null);
        return;
      }
      setHasil(data.hasil);
    } catch {
      setGalat("Tidak dapat terhubung ke server. Periksa koneksi internetmu.");
      setHasil(null);
    } finally {
      setMemuat(false);
    }
  }

  const poin = hasil ? pecahPoin(hasil) : [];

  return (
    <section aria-label="Analisis keuangan AI" className="kartu space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="pola-gelap grid h-9 w-9 shrink-0 place-items-center rounded-xl text-kuning">
            <Ikon nama="agen" className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold text-brand">Ringkasan Keuangan AI</h2>
            <p className="truncate text-xs text-slate-500">
              {konteks ?? "Laba bersih, peringatan piutang & saran kas"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void jalankan()}
          disabled={memuat}
          className="tombol-aksen min-h-10 shrink-0 px-3.5 text-sm"
        >
          {memuat ? (
            <>
              <span
                aria-hidden
                className="h-4 w-4 animate-spin rounded-full border-2 border-brand/25 border-t-brand"
              />
              Menganalisis…
            </>
          ) : (
            <>
              <Ikon nama="tren" className="h-4 w-4" />
              {hasil ? "Analisis Ulang" : "Analisis AI"}
            </>
          )}
        </button>
      </div>

      {galat && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200">
          <Ikon nama="peringatan" className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
          <span>{galat}</span>
        </p>
      )}

      {poin.length > 0 && (
        <ul className="space-y-2 rounded-xl bg-latar p-3.5 text-sm leading-relaxed text-slate-700 ring-1 ring-brand/10">
          {poin.map((teks, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-bold text-kuning">
                {i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <TeksTebal teks={teks} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
