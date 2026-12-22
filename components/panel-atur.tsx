"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  hapusAturanKategori,
  hapusKategoriKustom,
  isiDataContoh,
  resetDanIsiDataContoh,
  tambahAturanKategori,
  tambahKategoriKustom,
  tambahStok,
  ubahQtyStok,
  type HasilAksi,
} from "@/app/actions";
import { Ikon } from "@/components/ikon";
import type { AturanKategori, KategoriKustom, StokSparepart } from "@/lib/data";
import { KATEGORI_KELUAR, KATEGORI_MASUK, labelKategori, rupiah } from "@/lib/domain/uang";
import { kirimForm } from "@/lib/kirim-form";

type Props = {
  aturan: AturanKategori[];
  kategori: KategoriKustom[];
  stok: StokSparepart[];
  /** Ada pekerjaan, transaksi, stok, atau toko yang dikenali: isi ulang data contoh harus dikonfirmasi. */
  adaData: boolean;
};

export function PanelAtur({ aturan, kategori, stok, adaData }: Props) {
  const router = useRouter();
  const [prosesReset, mulaiReset] = useTransition();
  const [pesanReset, setPesanReset] = useState<HasilAksi>(null);
  const [konfirmasiReset, setKonfirmasiReset] = useState(false);

  const [hasilStok, aksiStok, prosesStok] = useActionState(tambahStok, null);
  const [hasilAturan, aksiAturan, prosesAturan] = useActionState(tambahAturanKategori, null);
  const [hasilKategori, aksiKategori, prosesKategori] = useActionState(tambahKategoriKustom, null);

  const formStokRef = useRef<HTMLFormElement>(null);
  const formAturanRef = useRef<HTMLFormElement>(null);
  const formKategoriRef = useRef<HTMLFormElement>(null);

  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    if (hasilStok?.ok) formStokRef.current?.reset();
  }, [hasilStok]);

  useEffect(() => {
    if (hasilAturan?.ok) formAturanRef.current?.reset();
  }, [hasilAturan]);

  useEffect(() => {
    if (hasilKategori?.ok) formKategoriRef.current?.reset();
  }, [hasilKategori]);

  const semuaKategoriKeluar = Array.from(
    new Set([...KATEGORI_KELUAR, ...kategori.filter((k) => k.tipe === "keluar").map((k) => k.name)]),
  );

  async function jalankanAksiItem(id: string, fn: () => Promise<unknown>) {
    setPendingId(id);
    try {
      await fn();
      router.refresh();
    } finally {
      setPendingId(null);
    }
  }

  const isiContoh = (aksi: () => Promise<HasilAksi>) =>
    mulaiReset(async () => {
      setPesanReset(await aksi());
      setKonfirmasiReset(false);
      router.refresh();
    });

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 lg:gap-6">
      <section className="kartu space-y-3" aria-label="Stok spare part">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
            <Ikon nama="kotak" className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-brand">Stok Spare Part</h2>
            <p className="text-xs text-slate-500">Asisten mengingatkan bila stok masih ada sebelum beli lagi</p>
          </div>
        </div>

        {stok.length > 0 ? (
          <ul className="divide-y divide-slate-100 rounded-xl bg-latar px-3 ring-1 ring-brand/10">
            {stok.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{s.nama_item}</p>
                  <p className="text-xs text-slate-500">
                    Sisa <strong>{s.qty_sisa}</strong> pcs · {rupiah(s.harga_beli)}/pcs
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={pendingId === s.id}
                    onClick={() => void jalankanAksiItem(s.id, () => ubahQtyStok(s.id, -1))}
                    aria-label={`Kurangi stok ${s.nama_item}`}
                    className="tombol-garis min-h-11 min-w-11 px-2.5 text-xs"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    disabled={pendingId === s.id}
                    onClick={() => void jalankanAksiItem(s.id, () => ubahQtyStok(s.id, 1))}
                    aria-label={`Tambah stok ${s.nama_item}`}
                    className="tombol-garis min-h-11 min-w-11 px-2.5 text-xs"
                  >
                    +
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500">Belum ada stok yang dicatat.</p>
        )}

        <form ref={formStokRef} action={aksiStok} onSubmit={(e) => kirimForm(e, aksiStok)} className="space-y-2 border-t border-slate-100 pt-3">
          <p className="text-xs font-semibold text-slate-700">Tambah stok</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input name="nama_item" type="text" required placeholder="Nama spare part" className="input min-h-11 text-sm sm:col-span-1" />
            <input name="qty_sisa" type="number" min={1} defaultValue={1} required placeholder="Qty" className="input min-h-11 text-sm" />
            <input name="harga_beli" type="number" min={0} defaultValue={0} required placeholder="Harga/pcs" className="input min-h-11 text-sm" />
          </div>
          {hasilStok && (
            <p role={hasilStok.ok ? "status" : "alert"} className={`text-xs font-medium ${hasilStok.ok ? "text-emerald-700" : "text-red-700"}`}>
              {hasilStok.pesan}
            </p>
          )}
          <button type="submit" disabled={prosesStok} className="tombol-utama min-h-11 w-full text-xs">
            <Ikon nama="plus" className="h-4 w-4" />
            {prosesStok ? "Menyimpan…" : "Tambah Stok"}
          </button>
        </form>
      </section>

      <section className="kartu space-y-3" aria-label="Toko yang dikenali">
        <div className="flex items-center gap-2.5">
          <span className="pola-gelap grid h-9 w-9 shrink-0 place-items-center rounded-xl text-kuning">
            <Ikon nama="agen" className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-brand">Toko yang Dikenali</h2>
            <p className="text-xs text-slate-500">Struk dari toko di daftar ini langsung masuk kategorinya</p>
          </div>
        </div>

        {aturan.length > 0 ? (
          <ul className="divide-y divide-slate-100 rounded-xl bg-latar px-3 ring-1 ring-brand/10">
            {aturan.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{a.toko}</p>
                  <p className="text-xs text-slate-500">
                    Masuk kategori <strong>{labelKategori(a.kategori)}</strong> · {a.sumber === "contoh" ? "Contoh" : a.sumber === "manual" ? "Manual" : "Dipelajari"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={pendingId === a.id}
                  onClick={() => void jalankanAksiItem(a.id, () => hapusAturanKategori(a.id))}
                  aria-label={`Hapus toko ${a.toko}`}
                  className="tombol-garis min-h-11 min-w-11 px-2.5 text-xs text-red-700"
                >
                  <Ikon nama="hapus" className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500">Belum ada toko yang dikenali. Asisten belajar setiap kamu menjawab pertanyaannya.</p>
        )}

        <form ref={formAturanRef} action={aksiAturan} onSubmit={(e) => kirimForm(e, aksiAturan)} className="space-y-2 border-t border-slate-100 pt-3">
          <p className="text-xs font-semibold text-slate-700">Tambah toko</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input name="toko" type="text" required placeholder="Nama toko (mis. Toko Jaya Elektronik)" className="input min-h-11 text-sm" />
            <select name="kategori" className="input min-h-11 text-sm">
              {semuaKategoriKeluar.map((k) => (
                <option key={k} value={k}>
                  {labelKategori(k)}
                </option>
              ))}
            </select>
          </div>
          {hasilAturan && (
            <p role={hasilAturan.ok ? "status" : "alert"} className={`text-xs font-medium ${hasilAturan.ok ? "text-emerald-700" : "text-red-700"}`}>
              {hasilAturan.pesan}
            </p>
          )}
          <button type="submit" disabled={prosesAturan} className="tombol-garis min-h-11 w-full text-xs">
            <Ikon nama="plus" className="h-4 w-4" />
            {prosesAturan ? "Menyimpan…" : "Simpan Toko"}
          </button>
        </form>
      </section>

      <section className="kartu space-y-3" aria-label="Kelola kategori pembukuan">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
            <Ikon nama="daftar" className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-brand">Kelola Kategori</h2>
            <p className="text-xs text-slate-500">Kategori bawaan servis elektronik & kategori tambahan</p>
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div>
            <p className="mb-1.5 font-semibold text-slate-600">Kategori Pengeluaran Bawaan</p>
            <div className="flex flex-wrap gap-1.5">
              {KATEGORI_KELUAR.map((k) => (
                <span key={k} className="rounded-lg bg-brand-50 px-2.5 py-1 font-medium text-brand">
                  {labelKategori(k)}
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 font-semibold text-slate-600">Kategori Pemasukan Bawaan</p>
            <div className="flex flex-wrap gap-1.5">
              {KATEGORI_MASUK.map((k) => (
                <span key={k} className="rounded-lg bg-kuning-50 px-2.5 py-1 font-medium text-brand">
                  {labelKategori(k)}
                </span>
              ))}
            </div>
          </div>
          {kategori.length > 0 && (
            <div>
              <p className="mb-1.5 font-semibold text-slate-600">Kategori Tambahan</p>
              <ul className="divide-y divide-slate-100 rounded-xl bg-latar px-3 ring-1 ring-brand/10">
                {kategori.map((k) => (
                  <li key={k.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span>
                      <strong className="font-medium text-slate-900">{k.name}</strong>{" "}
                      <span className="text-xs text-slate-500">({k.tipe === "masuk" ? "Pemasukan" : "Pengeluaran"})</span>
                    </span>
                    <button
                      type="button"
                      disabled={pendingId === k.id}
                      onClick={() => void jalankanAksiItem(k.id, () => hapusKategoriKustom(k.id))}
                      aria-label={`Hapus kategori ${k.name}`}
                      className="tombol-garis min-h-11 min-w-11 px-2.5 text-xs text-red-700"
                    >
                      <Ikon nama="hapus" className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <form ref={formKategoriRef} action={aksiKategori} onSubmit={(e) => kirimForm(e, aksiKategori)} className="space-y-2 border-t border-slate-100 pt-3">
          <p className="text-xs font-semibold text-slate-700">Tambah kategori baru</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input name="name" type="text" required placeholder="Nama kategori (mis. Kurir Ekspedisi)" className="input min-h-11 text-sm" />
            <select name="tipe" className="input min-h-11 text-sm" defaultValue="keluar">
              <option value="keluar">Pengeluaran</option>
              <option value="masuk">Pemasukan</option>
            </select>
          </div>
          {hasilKategori && (
            <p role={hasilKategori.ok ? "status" : "alert"} className={`text-xs font-medium ${hasilKategori.ok ? "text-emerald-700" : "text-red-700"}`}>
              {hasilKategori.pesan}
            </p>
          )}
          <button type="submit" disabled={prosesKategori} className="tombol-garis min-h-11 w-full text-xs">
            <Ikon nama="plus" className="h-4 w-4" />
            {prosesKategori ? "Menyimpan…" : "Tambah Kategori"}
          </button>
        </form>
      </section>

      <section className="kartu space-y-3" aria-label="Data contoh">
        <div>
          <h2 className="font-display text-sm font-bold text-brand">Data Contoh</h2>
          <p className="text-xs text-slate-500">
            Pekerjaan, transaksi, stok, dan toko contoh untuk mencoba ServisMate.
          </p>
        </div>
        {konfirmasiReset ? (
          <div role="alert" className="space-y-3 rounded-xl bg-red-50 p-3 ring-1 ring-red-200">
            <p className="text-sm font-medium text-red-900">
              Semua pekerjaan, transaksi, stok, dan toko yang dikenali akan dihapus dan diganti data contoh. Data tidak bisa dikembalikan.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={prosesReset}
                onClick={() => isiContoh(resetDanIsiDataContoh)}
                className="tombol flex-1 bg-red-700 text-sm text-white hover:bg-red-800"
              >
                {prosesReset ? "Mengisi ulang…" : "Ya, Hapus Semua"}
              </button>
              <button type="button" disabled={prosesReset} onClick={() => setKonfirmasiReset(false)} className="tombol-garis text-sm">
                Batal
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={prosesReset}
            onClick={() => (adaData ? setKonfirmasiReset(true) : isiContoh(isiDataContoh))}
            className="tombol-garis w-full text-sm"
          >
            {prosesReset ? "Mengisi…" : adaData ? "Isi Ulang Data Contoh" : "Isi Data Contoh"}
          </button>
        )}
        {pesanReset && (
          <p role={pesanReset.ok ? "status" : "alert"} className={`text-center text-xs font-medium ${pesanReset.ok ? "text-emerald-700" : "text-red-700"}`}>
            {pesanReset.pesan}
          </p>
        )}
      </section>
    </div>
  );
}
