"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { kembalikanStok } from "@/app/actions";
import { Ikon } from "@/components/ikon";
import { useTambah, type HasilKirim } from "@/components/pakai-tambah";
import { rupiah } from "@/lib/domain/uang";

type Props = {
  jobId: string;
  pemakaian: { id: string; nama_item: string; qty: number; harga_beli: number }[];
  stok: { id: string; nama_item: string; qty_sisa: number; harga_beli: number }[];
  /** false untuk Lunas/Batal: pakai dan kembalikan dikunci. */
  bisaUbah: boolean;
};

/** Sparepart dari stok untuk pekerjaan ini (spec stok-sparepart). Modalnya masuk untung, bukan arus kas. */
export function PanelStokPekerjaan({ jobId, pemakaian, stok, bisaUbah }: Props) {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  const [info, setInfo] = useState<{ ok: boolean; pesan: string } | null>(null);
  const [prosesBalik, mulaiBalik] = useTransition();
  const bisaPakai = bisaUbah && stok.length > 0;

  const selesai = useCallback((h: NonNullable<HasilKirim>) => {
    setInfo(h);
    setBuka(false);
  }, []);

  if (pemakaian.length === 0 && !bisaPakai) return null;

  return (
    <section aria-labelledby="judul-stok-pekerjaan" className="kartu space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
            <Ikon nama="kotak" className="h-5 w-5" />
          </span>
          <div>
            <h2 id="judul-stok-pekerjaan" className="font-display text-sm font-bold text-brand">
              Spare part dari stok
            </h2>
            <p className="text-xs text-slate-500">Modalnya ikut memotong untung pekerjaan</p>
          </div>
        </div>
        {bisaPakai && (
          <button
            type="button"
            onClick={() => {
              setInfo(null);
              setBuka((v) => !v);
            }}
            className="tombol-garis min-h-11 px-3 text-xs"
          >
            {buka ? "Batal" : "Pakai dari Stok"}
          </button>
        )}
      </div>

      {pemakaian.length > 0 ? (
        <ul className="divide-y divide-slate-100 text-sm">
          {pemakaian.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 py-2">
              <span>
                {p.nama_item} × {p.qty} · <span className="angka font-semibold">{rupiah(p.qty * p.harga_beli)}</span>
              </span>
              {bisaUbah && (
                <button
                  type="button"
                  disabled={prosesBalik}
                  onClick={() =>
                    mulaiBalik(async () => {
                      setInfo(await kembalikanStok(p.id));
                      router.refresh();
                    })
                  }
                  className="tombol-garis min-h-11 shrink-0 px-3 text-xs"
                >
                  Kembalikan ke Stok
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-500">Belum ada spare part dari stok.</p>
      )}

      {buka && <FormPakaiStok jobId={jobId} stok={stok} onTersimpan={selesai} />}

      {info && (
        <p role={info.ok ? "status" : "alert"} className={`text-xs font-medium ${info.ok ? "text-emerald-700" : "text-red-700"}`}>
          {info.pesan}
        </p>
      )}
    </section>
  );
}

type OpsiStok = { id: string; nama_item: string; qty_sisa: number; harga_beli?: number };

/** `onTersimpan` dibungkus useCallback oleh pemanggil. */
export function FormPakaiStok({ jobId, stok, onTersimpan }: { jobId: string; stok: OpsiStok[]; onTersimpan: (h: NonNullable<HasilKirim>) => void }) {
  const [hasil, proses, form] = useTambah("pakai_stok");
  useEffect(() => {
    if (hasil?.ok) onTersimpan(hasil);
  }, [hasil, onTersimpan]);

  return (
    <form {...form} className="space-y-3 rounded-xl bg-latar p-3 ring-1 ring-brand/10">
      <input type="hidden" name="job_id" value={jobId} />
      <label className="block">
        <span className="label">Spare Part *</span>
        <select name="stock_item_id" required className="input">
          {stok.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nama_item} · sisa {s.qty_sisa}{s.harga_beli === undefined ? "" : ` · ${rupiah(s.harga_beli)}/pcs`}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="label">Jumlah *</span>
        <input name="qty" type="number" inputMode="numeric" min={1} step={1} defaultValue={1} required className="input" />
      </label>
      {hasil && !hasil.ok && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {hasil.pesan}
        </p>
      )}
      <button type="submit" disabled={proses} className="tombol-utama min-h-11 w-full">
        <Ikon nama="cek" className="h-4 w-4" />
        {proses ? "Menyimpan…" : "Pakai"}
      </button>
    </form>
  );
}
