"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { hapusTransaksi, lunasiUtang, ubahTransaksi, type HasilAksi } from "@/app/actions";
import { Ikon } from "@/components/ikon";
import { PilihMetode } from "@/components/panel-pembayaran";
import { KATEGORI_KELUAR, KATEGORI_MASUK, KATEGORI_PRIBADI, labelKategori, rupiah, TEMPAT_BELANJA, type MetodeBayar } from "@/lib/domain/uang";
import { kirimForm } from "@/lib/kirim-form";

/** Checkbox "Utang ke toko" (kolom tempo); hanya dirender untuk Pengeluaran. */
export function CentangTempo({ awal = false }: { awal?: boolean }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl bg-white px-3 text-sm ring-1 ring-slate-300">
      <input type="checkbox" name="tempo" defaultChecked={awal} className="h-5 w-5 accent-brand" />
      <span>
        Utang ke toko
        <span className="block text-xs text-slate-500">Belum dibayar, dilunasi nanti</span>
      </span>
    </label>
  );
}

export type DataEditTransaksi = {
  id: string;
  tipe: "masuk" | "keluar";
  total: number;
  kategori: string;
  toko: string | null;
  tanggal: string;
  job_id: string | null;
  status: "ok" | "perlu_dicek";
  catatan: string | null;
  metode?: MetodeBayar;
  tempo?: boolean;
  tempo_lunas?: string | null;
};

type Props = {
  tx: DataEditTransaksi;
  pekerjaan?: { id: string; nama: string }[];
  kategoriTambahan?: { keluar: string[]; masuk: string[] };
};

export function AksiTransaksi({
  tx,
  pekerjaan = [],
  kategoriTambahan = { keluar: [], masuk: [] },
}: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<"lihat" | "edit" | "hapus">("lihat");
  const [tipe, setTipe] = useState<"masuk" | "keluar">(tx.tipe);
  const [pribadi, setPribadi] = useState(tx.kategori === KATEGORI_PRIBADI);
  const [galatHapus, setGalatHapus] = useState<string | null>(null);
  const [prosesHapus, mulaiHapus] = useTransition();
  const [galatLunas, setGalatLunas] = useState<string | null>(null);
  const [prosesLunas, mulaiLunas] = useTransition();

  const [hasilEdit, aksiEdit, prosesEdit] = useActionState(async (prev: HasilAksi, fd: FormData) => {
    const r = await ubahTransaksi(prev, fd);
    if (r?.ok) {
      setMode("lihat");
      router.refresh();
    }
    return r;
  }, null);

  const bawaan = tipe === "keluar" ? KATEGORI_KELUAR : KATEGORI_MASUK;
  const tambahan = tipe === "keluar" ? kategoriTambahan.keluar : kategoriTambahan.masuk;
  const opsiKategori = Array.from(new Set([...bawaan, ...tambahan, ...(tx.tipe === tipe ? [tx.kategori] : [])]));

  if (mode === "edit") {
    return (
      <form
        action={aksiEdit}
        onSubmit={(e) => kirimForm(e, aksiEdit)}
        className="space-y-3 rounded-xl bg-latar p-3 ring-1 ring-brand/15"
        aria-label="Edit transaksi"
      >
        <input type="hidden" name="id" value={tx.id} />

        <div className="grid grid-cols-2 gap-2">
          {(["keluar", "masuk"] as const).map((t) => (
            <label
              key={t}
              className={`tombol min-h-11 cursor-pointer text-xs ring-1 ${
                tipe === t ? "bg-brand text-white ring-brand" : "bg-white text-slate-700 ring-slate-300"
              }`}
            >
              <input
                type="radio"
                name="tipe"
                value={t}
                checked={tipe === t}
                onChange={() => {
                  setTipe(t);
                  setPribadi(t === tx.tipe && tx.kategori === KATEGORI_PRIBADI);
                }}
                className="sr-only"
              />
              <Ikon nama={t} className="h-3.5 w-3.5" />
              {t === "keluar" ? "Pengeluaran" : "Pemasukan"}
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <label className="block">
            <span className="label text-xs">Nominal (Rp) *</span>
            <input
              name="total"
              type="number"
              min={1}
              required
              defaultValue={tx.total}
              className="input min-h-11 text-sm"
            />
          </label>
          <label className="block">
            <span className="label text-xs">Tanggal *</span>
            <input
              name="tanggal"
              type="date"
              required
              defaultValue={tx.tanggal.slice(0, 10)}
              className="input min-h-11 text-sm"
            />
          </label>
          <label className="block">
            <span className="label text-xs">Kategori</span>
            <select
              name="kategori"
              key={tipe}
              defaultValue={opsiKategori.includes(tx.kategori) ? tx.kategori : opsiKategori[0]}
              onChange={(e) => setPribadi(e.target.value === KATEGORI_PRIBADI)}
              className="input min-h-11 text-sm"
            >
              {opsiKategori.map((k) => (
                <option key={k} value={k}>
                  {labelKategori(k)}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label text-xs">{tipe === "keluar" ? "Toko / Tempat" : "Dari"}</span>
            <input
              name="toko"
              type="text"
              list={`tempat-${tx.id}`}
              defaultValue={tx.toko ?? ""}
              placeholder={tipe === "keluar" ? "Toko Spare Part" : "Nama pelanggan"}
              className="input min-h-11 text-sm"
            />
            <datalist id={`tempat-${tx.id}`}>
              {TEMPAT_BELANJA.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </label>
          <div className="col-span-2">
            <PilihMetode awal={tx.metode ?? "tunai"} />
          </div>
          {tipe === "keluar" && (
            <div className="col-span-2">
              <CentangTempo awal={tx.tempo} />
            </div>
          )}
          {pribadi ? (
            <input type="hidden" name="job_id" value="" />
          ) : (
          <label className="block">
            <span className="label text-xs">Pekerjaan terkait</span>
            <select name="job_id" defaultValue={tx.job_id ?? ""} className="input min-h-11 text-sm">
              <option value="">— tidak terkait pekerjaan —</option>
              {pekerjaan.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.nama}
                </option>
              ))}
            </select>
          </label>
          )}
          <label className="block">
            <span className="label text-xs">Status</span>
            <select name="status" defaultValue={tx.status} className="input min-h-11 text-sm">
              <option value="ok">Sudah Dicek</option>
              <option value="perlu_dicek">Perlu Dicek</option>
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="label text-xs">Catatan</span>
            <input name="catatan" type="text" defaultValue={tx.catatan ?? ""} className="input min-h-11 text-sm" />
          </label>
        </div>

        {hasilEdit && !hasilEdit.ok && (
          <p role="alert" className="text-xs font-medium text-red-700">
            {hasilEdit.pesan}
          </p>
        )}

        <div className="flex gap-2">
          <button type="submit" disabled={prosesEdit} className="tombol-utama min-h-11 flex-1 text-xs">
            <Ikon nama="cek" className="h-4 w-4" />
            {prosesEdit ? "Menyimpan…" : "Simpan"}
          </button>
          <button
            type="button"
            disabled={prosesEdit}
            onClick={() => setMode("lihat")}
            className="tombol-garis min-h-11 px-3 text-xs"
          >
            Batal
          </button>
        </div>
      </form>
    );
  }

  if (mode === "hapus") {
    return (
      <div className="space-y-2 rounded-xl bg-red-50 p-3 ring-1 ring-red-200">
        <p className="text-xs font-medium text-red-900">
          Hapus transaksi <strong>{tx.toko || labelKategori(tx.kategori)}</strong> ({rupiah(tx.total)})?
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
                const r = await hapusTransaksi(tx.id);
                if (r && !r.ok) {
                  setGalatHapus(r.pesan);
                } else {
                  setMode("lihat");
                  router.refresh();
                }
              })
            }
            className="tombol min-h-11 flex-1 bg-red-600 text-xs text-white hover:bg-red-700"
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
            className="tombol-garis min-h-11 px-3 text-xs"
          >
            Batal
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
    {galatLunas && (
      <p role="alert" className="text-right text-xs font-medium text-red-700">
        {galatLunas}
      </p>
    )}
    <div className="flex flex-wrap items-center justify-end gap-2">
      {tx.tipe === "keluar" && tx.tempo && !tx.tempo_lunas && (
        <button
          type="button"
          disabled={prosesLunas}
          onClick={() =>
            mulaiLunas(async () => {
              const r = await lunasiUtang(tx.id);
              setGalatLunas(r?.ok ? null : (r?.pesan ?? "Gagal menandai utang lunas."));
              router.refresh();
            })
          }
          className="tombol-utama mr-auto min-h-11 px-3 text-xs whitespace-nowrap"
        >
          <Ikon nama="cek" className="h-3.5 w-3.5" />
          {prosesLunas ? "Menyimpan…" : "Tandai Sudah Dibayar"}
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          setTipe(tx.tipe);
          setPribadi(tx.kategori === KATEGORI_PRIBADI);
          setMode("edit");
        }}
        className="tombol-garis min-h-11 px-3 text-xs whitespace-nowrap"
      >
        <Ikon nama="pensil" className="h-3.5 w-3.5" />
        Edit
      </button>
      <button
        type="button"
        onClick={() => setMode("hapus")}
        className="tombol-garis min-h-11 px-3 text-xs text-red-700 ring-red-200 hover:bg-red-50 whitespace-nowrap"
      >
        <Ikon nama="hapus" className="h-3.5 w-3.5" />
        Hapus
      </button>
    </div>
    </div>
  );
}
