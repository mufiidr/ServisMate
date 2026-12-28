"use client";

import { useCallback, useEffect, useState } from "react";
import { Ikon } from "@/components/ikon";
import { useTambah, type HasilKirim } from "@/components/pakai-tambah";
import { LABEL_METODE, METODE_BAYAR, rupiah, type MetodeBayar } from "@/lib/domain/uang";

type Props = {
  jobId: string;
  sisa: number;
  /** false untuk Lunas/Batal: tombol "Catat Pembayaran" tidak ditampilkan. */
  bisaBayar: boolean;
};

const TAMBAH = [10_000, 50_000, 100_000] as const;

/** DP atau cicilan pelanggan (spec pembayaran-pekerjaan). */
export function PanelPembayaran({ jobId, sisa, bisaBayar }: Props) {
  const [buka, setBuka] = useState(false);
  const [tersimpan, setTersimpan] = useState("");
  const selesai = useCallback((h: NonNullable<HasilKirim>) => {
    setTersimpan(h.pesan);
    setBuka(false);
  }, []);

  if (!bisaBayar) return null;

  return (
    <section aria-label="Pembayaran pelanggan" className="kartu space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
            <Ikon nama="dompet" className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-brand">Pembayaran Pelanggan</h2>
            <p className="text-xs text-slate-500">DP atau cicilan · sisa {rupiah(sisa)}</p>
          </div>
        </div>
        <button type="button" onClick={() => { setTersimpan(""); setBuka((v) => !v); }} className="tombol-garis min-h-11 px-3 text-xs">
          {buka ? "Batal" : "Catat Pembayaran"}
        </button>
      </div>

      {buka && <FormPembayaran jobId={jobId} sisa={sisa} onTersimpan={selesai} />}

      {tersimpan && (
        <p role="status" className="text-xs font-medium text-emerald-700">
          {tersimpan}
        </p>
      )}
    </section>
  );
}

/** `onTersimpan` dibungkus useCallback oleh pemanggil. */
export function FormPembayaran({ jobId, sisa, onTersimpan }: { jobId: string; sisa: number; onTersimpan: (h: NonNullable<HasilKirim>) => void }) {
  const [nominal, setNominal] = useState(0);
  const [hasil, proses, form] = useTambah("pembayaran");

  useEffect(() => {
    if (hasil?.ok) {
      setNominal(0); // eslint-disable-line react-hooks/set-state-in-effect -- kosongkan form setelah pembayaran tersimpan
      onTersimpan(hasil);
    }
  }, [hasil, onTersimpan]);

  return (
    <form {...form} className="space-y-3 rounded-xl bg-latar p-3 ring-1 ring-brand/10">
      <input type="hidden" name="job_id" value={jobId} />
      <label className="block">
        <span className="label">Nominal (Rp) *</span>
        <input
          name="total"
          type="number"
          inputMode="numeric"
          min={1}
          value={nominal || ""}
          onChange={(e) => setNominal(Number(e.target.value) || 0)}
          className="input angka"
          placeholder="0"
          required
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {TAMBAH.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setNominal((v) => v + n)}
            className="tombol-garis min-h-11 px-3 text-xs"
          >
            +{n / 1000}rb
          </button>
        ))}
        {sisa > 0 && (
          <button type="button" onClick={() => setNominal(sisa)} className="tombol-garis min-h-11 px-3 text-xs">
            Lunasi {rupiah(sisa)}
          </button>
        )}
      </div>
      <PilihMetode />
      <label className="block">
        <span className="label">Tanggal</span>
        <input name="tanggal" type="date" className="input" />
      </label>
      {hasil && !hasil.ok && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {hasil.pesan}
        </p>
      )}
      <button className="tombol-utama w-full text-sm" disabled={proses}>
        {proses ? "Menyimpan…" : "Simpan Pembayaran"}
      </button>
    </form>
  );
}

/** Pilihan Tunai / Transfer / QRIS (spec pencatatan-transaksi: Metode bayar transaksi). */
export function PilihMetode({ awal = "tunai" }: { awal?: MetodeBayar }) {
  return (
    <fieldset>
      <legend className="label">Metode bayar</legend>
      <div className="flex gap-2">
        {METODE_BAYAR.map((m) => (
          <label
            key={m}
            className="flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-xl bg-white px-2 text-sm font-medium text-slate-700 ring-1 ring-brand/15 has-checked:bg-brand has-checked:text-white has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand"
          >
            <input type="radio" name="metode" value={m} defaultChecked={m === awal} className="sr-only" />
            {LABEL_METODE[m]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
