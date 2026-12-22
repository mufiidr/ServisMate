"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { batalkanPekerjaan, majukanStatus, tungguSparepart, type HasilAksi } from "@/app/actions";
import { Ikon } from "@/components/ikon";
import { bisaBatal, bisaTungguSparepart, type StatusPekerjaan } from "@/lib/domain/pekerjaan";
import { LABEL_METODE, METODE_BAYAR, rupiah } from "@/lib/domain/uang";

const TEKS: Partial<Record<StatusPekerjaan, string>> = {
  diterima: "Mulai Kerjakan",
  dikerjakan: "Tandai Siap Diambil",
  menunggu_sparepart: "Lanjut Kerjakan",
  selesai: "Tandai Lunas",
};

export function TombolStatus({ jobId, status, sisa }: { jobId: string; status: StatusPekerjaan; sisa: number }) {
  const router = useRouter();
  const [proses, mulai] = useTransition();
  const [galat, setGalat] = useState<string | null>(null);
  // Pesan sukses batal, mis. "Kembalikan Rp50.000 ke pelanggan." (tetap tampil walau status sudah Batal).
  const [info, setInfo] = useState<string | null>(null);
  const [batal, setBatal] = useState(false);
  const [pilihMetode, setPilihMetode] = useState(false);
  const [ongkos, setOngkos] = useState("");
  const teks = TEKS[status];
  const perluMetode = status === "selesai" && sisa > 0;
  const tampilMetode = pilihMetode && perluMetode;

  const jalankan = (aksi: () => Promise<HasilAksi>, tampilkanSukses = false) =>
    mulai(async () => {
      const r = await aksi();
      setGalat(r && !r.ok ? r.pesan : null);
      setInfo(tampilkanSukses && r?.ok ? r.pesan : null);
      if (r?.ok) {
        setBatal(false);
        setPilihMetode(false);
      }
      router.refresh();
    });

  const pesanInfo = info && (
    <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900 ring-1 ring-amber-200">
      {info}
    </p>
  );
  if (!teks && !bisaBatal(status)) return pesanInfo || null;
  return (
    <div className="space-y-2">
      {teks && !tampilMetode && (
        <button
          type="button"
          className="tombol-aksen min-h-12 w-full"
          disabled={proses}
          onClick={() => (perluMetode ? setPilihMetode(true) : jalankan(() => majukanStatus(jobId)))}
        >
          {proses ? "Menyimpan…" : <><Ikon nama="cek" /> {teks}</>}
        </button>
      )}
      {tampilMetode && (
        <div role="group" aria-labelledby="judul-terima" className="kartu space-y-3">
          <p id="judul-terima" className="font-semibold text-slate-900">Terima {rupiah(sisa)} lewat</p>
          <div className="grid grid-cols-3 gap-2">
            {METODE_BAYAR.map((m) => (
              <button key={m} type="button" className="tombol-utama px-2 text-sm" disabled={proses} onClick={() => jalankan(() => majukanStatus(jobId, m))}>
                {LABEL_METODE[m]}
              </button>
            ))}
          </div>
          <button type="button" className="tombol-garis w-full text-sm" disabled={proses} onClick={() => setPilihMetode(false)}>
            Batal
          </button>
        </div>
      )}
      <div className="flex gap-2">
        {bisaTungguSparepart(status) && (
          <button type="button" className="tombol-garis min-h-11 flex-1 text-sm" disabled={proses} onClick={() => jalankan(() => tungguSparepart(jobId))}>
            Tunggu Spare Part
          </button>
        )}
        {bisaBatal(status) && !batal && (
          <button
            type="button"
            className="tombol-garis min-h-11 flex-1 text-sm text-red-700 ring-red-200 hover:bg-red-50"
            disabled={proses}
            onClick={() => setBatal(true)}
          >
            Batalkan Pekerjaan
          </button>
        )}
      </div>
      {batal && (
        <form
          className="space-y-2 rounded-xl bg-red-50 p-3 ring-1 ring-red-200"
          onSubmit={(e) => {
            e.preventDefault();
            jalankan(() => batalkanPekerjaan(jobId, ongkos), true);
          }}
        >
          <label htmlFor="ongkos-cek" className="block text-sm font-semibold text-slate-800">
            Ongkos cek (Rp)
          </label>
          <input
            id="ongkos-cek"
            type="number"
            inputMode="numeric"
            step={1000}
            placeholder="0"
            value={ongkos}
            onChange={(e) => setOngkos(e.target.value)}
            className="input min-h-11 text-sm"
          />
          <p className="text-xs text-slate-600">Kosongkan bila pelanggan tidak dikenai biaya. Pekerjaan batal tidak bisa diubah lagi.</p>
          <div className="flex gap-2">
            <button type="submit" disabled={proses} className="tombol-utama min-h-11 flex-1 bg-red-700 text-sm hover:bg-red-800">
              {proses ? "Menyimpan…" : "Ya, Batalkan"}
            </button>
            <button type="button" className="tombol-garis min-h-11 px-4 text-sm" onClick={() => setBatal(false)}>
              Tidak
            </button>
          </div>
        </form>
      )}
      {galat && (
        <p role="alert" className="text-sm text-red-700">
          {galat}
        </p>
      )}
    </div>
  );
}
