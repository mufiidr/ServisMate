"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { jawabPertanyaan } from "@/app/actions";
import { Ikon } from "@/components/ikon";
import type { Pilihan } from "@/lib/agent/agen";

export type DataPertanyaan = { id: string; pertanyaan: string; alasan: string | null; pilihan: Pilihan[] };
export type OpsiPekerjaan = { id: string; nama: string };

function KepalaAgen({ status }: { status: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="pola-gelap grid h-9 w-9 shrink-0 place-items-center rounded-xl text-kuning">
        <Ikon nama="agen" className="h-5 w-5" />
      </span>
      <div className="leading-tight">
        <p className="text-sm font-semibold text-slate-900">Asisten ServisMate</p>
        <p className="text-xs text-slate-500">{status}</p>
      </div>
    </div>
  );
}

export function KartuPertanyaan({ q, pekerjaan }: { q: DataPertanyaan; pekerjaan: OpsiPekerjaan[] }) {
  const router = useRouter();
  const [proses, mulai] = useTransition();
  const [pesan, setPesan] = useState<{ ok: boolean; teks: string } | null>(null);
  const [pilihLain, setPilihLain] = useState(false);

  function jawab(nilai: string) {
    mulai(async () => {
      const r = await jawabPertanyaan(q.id, nilai);
      setPesan(r ? { ok: r.ok, teks: r.pesan } : null);
      router.refresh();
    });
  }

  if (pesan?.ok) {
    return (
      <div role="status" className="kartu flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand text-kuning">
          <Ikon nama="cek" className="h-5 w-5" tebal={2.6} />
        </span>
        <p className="pt-1.5 text-sm font-medium text-slate-800">{pesan.teks}</p>
      </div>
    );
  }

  const [utama, ...lain] = q.pilihan;
  return (
    <section aria-label="Pertanyaan asisten" className="kartu relative overflow-hidden pl-5">
      <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-oranye" />
      <KepalaAgen status="Butuh jawabanmu" />
      <p className="mt-3 font-display text-[17px] leading-snug font-semibold text-slate-900">{q.pertanyaan}</p>
      {q.alasan && (
        <p className="mt-2 flex gap-1.5 text-sm text-slate-600">
          <Ikon nama="peringatan" className="mt-0.5 h-4 w-4 shrink-0 text-oranye-tua" />
          {q.alasan}
        </p>
      )}
      <div className="mt-4 space-y-2">
        {utama && (
          <button type="button" disabled={proses} onClick={() => (utama.nilai === "lain" ? setPilihLain((v) => !v) : jawab(utama.nilai))} className="tombol-utama w-full">
            {utama.nilai.startsWith("job:") && <Ikon nama="cek" />}
            {utama.nilai.startsWith("job:") ? `Ya, ${utama.label}` : utama.label}
          </button>
        )}
        <div className="flex flex-wrap gap-2">
          {lain.map((p) => (
            <button
              key={p.nilai}
              type="button"
              disabled={proses}
              onClick={() => (p.nilai === "lain" ? setPilihLain((v) => !v) : jawab(p.nilai))}
              aria-expanded={p.nilai === "lain" ? pilihLain : undefined}
              className="tombol-garis min-h-11 flex-auto px-3 text-sm"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
      {pilihLain && (
        <label className="mt-3 block">
          <span className="label">Pilih pekerjaan</span>
          <select className="input" defaultValue="" disabled={proses} onChange={(e) => e.target.value && jawab(`job:${e.target.value}`)}>
            <option value="" disabled>
              — pilih —
            </option>
            {pekerjaan.map((j) => (
              <option key={j.id} value={j.id}>
                {j.nama}
              </option>
            ))}
          </select>
        </label>
      )}
      {pesan && !pesan.ok && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {pesan.teks}
        </p>
      )}
    </section>
  );
}
