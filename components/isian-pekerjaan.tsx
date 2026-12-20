"use client";

import { useId, useState, type ReactNode } from "react";
import { JENIS_PERANGKAT } from "@/lib/domain/pekerjaan";
import { KODE_NEGARA, nomorLokal } from "@/lib/domain/pesan-pelanggan";

const LAINNYA = "Lainnya";
const kelas = (ringkas: boolean) => ({
  label: ringkas ? "label text-xs" : "label",
  tinggi: ringkas ? "min-h-10 text-sm" : "min-h-11 text-base",
});
// Bingkai bergaya .input untuk isian berawalan/berakhiran; fokus ditandai lewat focus-within.
const bingkai =
  "flex w-full items-center rounded-xl border border-slate-300 bg-white transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10";

/** Isian rupiah: tampil "Rp 200.000,00", terkirim integer lewat input tersembunyi (spec pekerjaan-servis: Isian nominal rupiah). */
export function IsianRupiah({
  nama,
  label,
  awal = 0,
  nilai,
  onNilai,
  readOnly = false,
  wajib = false,
  ringkas = false,
  keterangan,
}: {
  nama: string;
  label: string;
  awal?: number;
  nilai?: number;
  onNilai?: (n: number) => void;
  readOnly?: boolean;
  wajib?: boolean;
  ringkas?: boolean;
  keterangan?: string;
}) {
  const id = useId();
  const [lokal, setLokal] = useState(awal);
  const angka = nilai ?? lokal;
  const teks = angka ? angka.toLocaleString("id-ID") : "";
  const k = kelas(ringkas);
  return (
    <div>
      <label htmlFor={id} className={k.label}>
        {label}
        {wajib && <span className="text-red-700" aria-hidden> *</span>}
      </label>
      {/* Label kedua membungkus bingkai: ketuk di mana pun memfokuskan isian. */}
      <label htmlFor={id} className={`${bingkai} cursor-text ${readOnly ? "bg-slate-50" : ""}`}>
        <span className="pr-1.5 pl-3 font-medium text-slate-500" aria-hidden>Rp</span>
        {/* Span bayangan menentukan lebar input agar ",00" menempel tepat di belakang angka. */}
        <span className={`angka inline-grid shrink-0 items-center ${k.tinggi}`}>
          <span className="invisible col-start-1 row-start-1 pr-px whitespace-pre" aria-hidden>
            {teks || "0"}
          </span>
          <input
            id={id}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            size={1}
            readOnly={readOnly}
            placeholder="0"
            value={teks}
            onChange={(e) => {
              const n = Number(e.target.value.replace(/\D/g, "").slice(0, 12)) || 0;
              setLokal(n);
              onNilai?.(n);
            }}
            className="col-start-1 row-start-1 w-full min-w-0 bg-transparent p-0 focus:outline-none"
          />
        </span>
        <span className={`angka flex-1 pr-3 ${angka ? "text-slate-900" : "text-slate-400"}`} aria-hidden>,00</span>
      </label>
      <input type="hidden" name={nama} value={angka} />
      {keterangan && <span className="mt-1 block text-xs text-slate-500">{keterangan}</span>}
    </div>
  );
}

/** Bendera SVG: emoji bendera tidak tampil di Windows. Tambah entri saat negara baru ditambahkan. */
const BENDERA: Record<string, ReactNode> = {
  "62": (
    <svg viewBox="0 0 3 2" className="h-3.5 w-5 shrink-0 rounded-[2px] ring-1 ring-slate-300" aria-hidden>
      <rect width="3" height="1" fill="#E70011" />
      <rect y="1" width="3" height="1" fill="#FFFFFF" />
    </svg>
  ),
};

/** Nomor Telepon dengan pilihan kode negara; terkirim "+62812…" (spec pekerjaan-servis: Nomor telepon dengan kode negara). */
export function IsianTelepon({ awal, ringkas = false }: { awal?: string | null; ringkas?: boolean }) {
  const id = useId();
  const [kode, setKode] = useState<string>(KODE_NEGARA[0].kode);
  const [lokal, setLokal] = useState(nomorLokal(awal));
  const k = kelas(ringkas);
  const digit = lokal.replace(/\D/g, "").replace(/^0+/, "");
  return (
    <div>
      <label htmlFor={id} className={k.label}>Nomor Telepon</label>
      <div className={bingkai}>
        <span className="flex shrink-0 items-center self-stretch rounded-l-xl bg-slate-50 pl-3">{BENDERA[kode]}</span>
        <select
          aria-label="Kode negara"
          value={kode}
          onChange={(e) => setKode(e.target.value)}
          className={`shrink-0 border-r border-slate-200 bg-slate-50 pr-1 pl-1.5 focus:outline-none ${k.tinggi}`}
        >
          {KODE_NEGARA.map((n) => (
            <option key={n.kode} value={n.kode} title={n.nama}>
              +{n.kode}
            </option>
          ))}
        </select>
        <input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="812 3456 7890"
          value={lokal}
          onChange={(e) => setLokal(e.target.value)}
          className={`min-w-0 flex-1 bg-transparent px-3 focus:outline-none ${k.tinggi}`}
        />
      </div>
      <input type="hidden" name="no_hp" value={digit ? `+${kode}${digit}` : ""} />
    </div>
  );
}

/** Dropdown perangkat dengan "Lainnya" (spec pekerjaan-servis: Pilihan perangkat). */
export function IsianPerangkat({
  awal = "",
  onNilai,
  ringkas = false,
}: {
  awal?: string;
  onNilai?: (perangkat: string) => void;
  ringkas?: boolean;
}) {
  const id = useId();
  const diDaftar = (JENIS_PERANGKAT as readonly string[]).includes(awal);
  const [pilihan, setPilihan] = useState(awal ? (diDaftar ? awal : LAINNYA) : "");
  const [teks, setTeks] = useState(diDaftar ? "" : awal);
  const k = kelas(ringkas);
  const nilai = pilihan === LAINNYA ? teks : pilihan;
  return (
    <div className="space-y-2">
      <label htmlFor={id} className={k.label}>
        Perangkat<span className="text-red-700" aria-hidden> *</span>
      </label>
      <select
        id={id}
        value={pilihan}
        onChange={(e) => {
          setPilihan(e.target.value);
          onNilai?.(e.target.value === LAINNYA ? teks : e.target.value);
        }}
        className={`input ${k.tinggi}`}
      >
        <option value="" disabled>
          Pilih perangkat
        </option>
        {JENIS_PERANGKAT.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
        <option value={LAINNYA}>{LAINNYA}</option>
      </select>
      {pilihan === LAINNYA && (
        <input
          aria-label="Tulis perangkat"
          placeholder="Tulis perangkat"
          maxLength={100}
          value={teks}
          onChange={(e) => {
            setTeks(e.target.value);
            onNilai?.(e.target.value);
          }}
          className={`input ${k.tinggi}`}
        />
      )}
      <input type="hidden" name="perangkat" value={nilai} />
    </div>
  );
}
