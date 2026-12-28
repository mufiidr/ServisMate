"use client";

import { useCallback, useEffect, useState } from "react";
import { Ikon } from "@/components/ikon";
import { useTambah, type HasilKirim } from "@/components/pakai-tambah";
import type { KlaimGaransi } from "@/lib/data";
import { rupiah, tanggalId } from "@/lib/domain/uang";

type Props = {
  jobId: string;
  garansiHingga: string | null;
  klaim: KlaimGaransi[];
};

export function PanelGaransi({ jobId, garansiHingga, klaim }: Props) {
  const [bukaForm, setBukaForm] = useState(false);
  const [tersimpan, setTersimpan] = useState("");
  const selesai = useCallback((h: NonNullable<HasilKirim>) => {
    setTersimpan(h.pesan);
    setBukaForm(false);
  }, []);

  return (
    <section aria-label="Garansi servis" className="kartu space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
            <Ikon nama="garansi" className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-brand">Garansi Servis</h2>
            <p className="text-xs text-slate-500">
              {garansiHingga
                ? `Berlaku s/d ${tanggalId(garansiHingga)}`
                : "Garansi 30 hari aktif saat pekerjaan selesai"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => { setTersimpan(""); setBukaForm((v) => !v); }}
          className="tombol-garis min-h-11 px-3 text-xs"
        >
          {bukaForm ? "Batal" : "Klaim Garansi"}
        </button>
      </div>

      {bukaForm && <FormGaransi jobId={jobId} onTersimpan={selesai} />}

      {tersimpan && (
        <p role="status" className="text-xs font-medium text-emerald-700">
          {tersimpan}
        </p>
      )}

      {klaim.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-xl bg-latar px-3 text-sm ring-1 ring-brand/10">
          {klaim.map((k) => (
            <li key={k.id} className="flex items-start justify-between gap-2 py-2.5">
              <div>
                <p className="font-medium text-slate-800">{k.keluhan}</p>
                <p className="text-xs text-slate-500">Klaim {tanggalId(k.tanggal)}</p>
              </div>
              <span className="angka shrink-0 font-semibold text-oranye-tua">
                {k.biaya_tambahan > 0 ? `−${rupiah(k.biaya_tambahan)}` : "Rp0"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** `onTersimpan` dibungkus useCallback oleh pemanggil. */
export function FormGaransi({ jobId, onTersimpan }: { jobId: string; onTersimpan: (h: NonNullable<HasilKirim>) => void }) {
  const [hasil, proses, form] = useTambah("garansi");
  useEffect(() => {
    if (hasil?.ok) onTersimpan(hasil);
  }, [hasil, onTersimpan]);

  return (
    <form {...form} className="space-y-3 rounded-xl bg-latar p-3 ring-1 ring-brand/10">
      <input type="hidden" name="job_id" value={jobId} />
      <label className="block">
        <span className="label">Keluhan garansi *</span>
        <input name="keluhan" className="input" placeholder="Mis. TV mati lagi setelah 3 hari" required />
      </label>
      <label className="block">
        <span className="label">Biaya tambahan spare part (Rp)</span>
        <input
          name="biaya_tambahan"
          type="number"
          inputMode="numeric"
          min={0}
          defaultValue={0}
          className="input"
          placeholder="0"
        />
        <span className="mt-1 block text-xs text-slate-500">
          Jika &gt; Rp0, otomatis dicatat sebagai pengeluaran yang mengurangi untung pekerjaan ini.
        </span>
      </label>
      {hasil && !hasil.ok && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {hasil.pesan}
        </p>
      )}
      <button className="tombol-utama w-full text-sm" disabled={proses}>
        {proses ? "Menyimpan…" : "Simpan Klaim Garansi"}
      </button>
    </form>
  );
}
