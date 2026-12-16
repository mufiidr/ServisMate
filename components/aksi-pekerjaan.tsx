"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { hapusPekerjaan, ubahPekerjaan, type HasilAksi } from "@/app/actions";
import { Ikon } from "@/components/ikon";
import { IsianTandaTerima, PESAN_FOTO_GAGAL, siapkanFotoPerangkat } from "@/components/isian-tanda-terima";
import { LABEL_STATUS, STATUS_BISA_DIUBAH, type StatusPekerjaan } from "@/lib/domain/pekerjaan";

export type DataEditPekerjaan = {
  id: string;
  pelanggan: string;
  no_hp: string | null;
  perangkat: string;
  kerusakan: string | null;
  tarif_jasa: number;
  harga_sparepart: number;
  status: StatusPekerjaan;
  merek_tipe: string | null;
  nomor_seri: string | null;
  kelengkapan: string | null;
  kondisi_awal: string | null;
  janji_selesai?: string | null;
};

export function AksiPekerjaan({
  job,
  keDaftarSetelahHapus = false,
}: {
  job: DataEditPekerjaan;
  keDaftarSetelahHapus?: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"lihat" | "edit" | "hapus">("lihat");
  const [galatHapus, setGalatHapus] = useState<string | null>(null);
  const [prosesHapus, mulaiHapus] = useTransition();

  const [galatFoto, setGalatFoto] = useState(false);
  const terkunci = job.status === "dibayar" || job.status === "batal";

  const [hasilEdit, aksiEdit, prosesEdit] = useActionState(async (prev: HasilAksi, fd: FormData) => {
    const fotoOk = await siapkanFotoPerangkat(fd);
    const r = await ubahPekerjaan(prev, fd);
    if (r?.ok) {
      setGalatFoto(!fotoOk);
      setMode("lihat");
      router.refresh();
    }
    return r;
  }, null);

  if (mode === "edit") {
    return (
      <form
        action={aksiEdit}
        className="mt-3 space-y-3 rounded-xl bg-latar p-3 ring-1 ring-brand/15"
        aria-label="Edit data pekerjaan"
      >
        <input type="hidden" name="id" value={job.id} />
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <label className="block">
            <span className="label text-xs">Pelanggan *</span>
            <input name="pelanggan" type="text" required defaultValue={job.pelanggan} className="input min-h-10 text-sm" />
          </label>
          <label className="block">
            <span className="label text-xs">No. HP</span>
            <input name="no_hp" type="tel" defaultValue={job.no_hp ?? ""} className="input min-h-10 text-sm" />
          </label>
          <label className="block">
            <span className="label text-xs">Perangkat *</span>
            <input name="perangkat" type="text" required defaultValue={job.perangkat} className="input min-h-10 text-sm" />
          </label>
          <label className="block">
            <span className="label text-xs">Tarif jasa (Rp)</span>
            <input
              name="tarif_jasa"
              type="number"
              min={0}
              required
              readOnly={terkunci}
              defaultValue={job.tarif_jasa}
              className="input min-h-10 text-sm"
            />
          </label>
          <label className="block">
            <span className="label text-xs">Harga sparepart ke pelanggan (Rp)</span>
            <input
              name="harga_sparepart"
              type="number"
              min={0}
              readOnly={terkunci}
              defaultValue={job.harga_sparepart}
              className="input min-h-10 text-sm"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="label text-xs">Janji selesai</span>
            <input name="janji_selesai" type="date" defaultValue={job.janji_selesai ?? ""} className="input min-h-10 text-sm" />
          </label>
          <label className="block sm:col-span-2">
            <span className="label text-xs">Kerusakan</span>
            <input name="kerusakan" type="text" defaultValue={job.kerusakan ?? ""} className="input min-h-10 text-sm" />
          </label>
          {terkunci ? (
            <p className="text-xs text-slate-600 sm:col-span-2">
              Status {LABEL_STATUS[job.status]}: status dan tagihan tidak bisa diubah karena pemasukannya sudah tercatat.
            </p>
          ) : (
            <label className="block sm:col-span-2">
              <span className="label text-xs">Status</span>
              <select name="status" defaultValue={job.status} className="input min-h-10 text-sm">
                {STATUS_BISA_DIUBAH.map((s) => (
                  <option key={s} value={s}>
                    {LABEL_STATUS[s]}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <IsianTandaTerima awal={job} ringkas />

        {hasilEdit && !hasilEdit.ok && (
          <p role="alert" className="text-xs font-medium text-red-700">
            {hasilEdit.pesan}
          </p>
        )}

        <div className="flex gap-2">
          <button type="submit" disabled={prosesEdit} className="tombol-utama min-h-10 flex-1 text-xs">
            <Ikon nama="cek" className="h-4 w-4" />
            {prosesEdit ? "Menyimpan…" : "Simpan"}
          </button>
          <button
            type="button"
            disabled={prosesEdit}
            onClick={() => setMode("lihat")}
            className="tombol-garis min-h-10 px-3 text-xs"
          >
            Tutup
          </button>
        </div>
      </form>
    );
  }

  if (mode === "hapus") {
    return (
      <div className="mt-3 space-y-2 rounded-xl bg-red-50 p-3 ring-1 ring-red-200">
        <p className="text-xs font-medium text-red-900">
          Hapus pekerjaan <strong>{job.perangkat} {job.pelanggan}</strong>? Transaksi terkait tetap disimpan di Riwayat.
        </p>
        {galatHapus && (
          <p role="alert" className="text-xs text-red-700">
            {galatHapus}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            disabled={prosesHapus}
            onClick={() =>
              mulaiHapus(async () => {
                const r = await hapusPekerjaan(job.id, keDaftarSetelahHapus);
                if (r && !r.ok) {
                  setGalatHapus(r.pesan);
                } else {
                  setMode("lihat");
                  router.refresh();
                }
              })
            }
            className="tombol min-h-10 flex-1 bg-red-600 text-xs text-white hover:bg-red-700"
          >
            <Ikon nama="hapus" className="h-4 w-4" />
            {prosesHapus ? "Menghapus…" : "Ya, Hapus"}
          </button>
          <button
            type="button"
            disabled={prosesHapus}
            onClick={() => {
              setGalatHapus(null);
              setMode("lihat");
            }}
            className="tombol-garis min-h-10 px-3 text-xs"
          >
            Batal
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {galatFoto && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {PESAN_FOTO_GAGAL}
        </p>
      )}
      <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
        <button
          type="button"
          onClick={() => setMode("edit")}
          className="tombol-garis min-h-10 px-3 text-xs whitespace-nowrap"
        >
          <Ikon nama="pensil" className="h-3.5 w-3.5" />
          Edit
        </button>
        <button
          type="button"
          onClick={() => setMode("hapus")}
          className="tombol-garis min-h-10 px-3 text-xs text-red-700 ring-red-200 hover:bg-red-50 whitespace-nowrap"
        >
          <Ikon nama="hapus" className="h-3.5 w-3.5" />
          Hapus
        </button>
      </div>
    </>
  );
}
