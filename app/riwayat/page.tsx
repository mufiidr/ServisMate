import Link from "next/link";
import { Suspense } from "react";
import { Ikon } from "@/components/ikon";
import { PanelEksporLaporan } from "@/components/panel-ekspor-laporan";
import { BarisTransaksi, Judul, Kosong, Memuat } from "@/components/umum";
import { kategoriKustom, semuaPekerjaan, transaksi } from "@/lib/data";
import { namaPekerjaan, sisaTagihan } from "@/lib/domain/pekerjaan";
import { diambilPribadi, hariIni, ringkasMetode, rupiah } from "@/lib/domain/uang";
import { utangAktif } from "@/lib/domain/utang";

export const metadata = { title: "Riwayat" };

const FILTER = [
  { kunci: "semua", label: "Semua" },
  { kunci: "dicek", label: "Perlu Dicek" },
  { kunci: "hari", label: "Hari Ini" },
  { kunci: "bulan", label: "Bulan Ini" },
  { kunci: "utang", label: "Utang Toko" },
] as const;

export default function Riwayat({ searchParams }: PageProps<"/riwayat">) {
  return (
    <>
      <Judul sub="Semua pemasukan dan pengeluaran">Riwayat</Judul>
      <Suspense fallback={<Memuat />}>
        <Isi searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Isi({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const filter = typeof sp.filter === "string" ? sp.filter : "semua";
  const cari = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  // shortcut: filter & cari di memori atas 200 transaksi terbaru; pindahkan ke query bila riwayat > 200 baris.
  const [semua, jobs, kustom] = await Promise.all([transaksi(), semuaPekerjaan(), kategoriKustom()]);
  const opsiPekerjaan = jobs.map((j) => ({ id: j.id, nama: namaPekerjaan(j) }));
  const kategoriTambahan = {
    keluar: kustom.filter((k) => k.tipe === "keluar").map((k) => k.name),
    masuk: kustom.filter((k) => k.tipe === "masuk").map((k) => k.name),
  };
  const hari = hariIni(); // setelah IO, agar tidak ikut prerender
  const daftar = semua.filter((t) => {
    if (filter === "dicek" && t.status !== "perlu_dicek") return false;
    if (filter === "hari" && t.tanggal !== hari) return false;
    if (filter === "bulan" && t.tanggal.slice(0, 7) !== hari.slice(0, 7)) return false;
    if (filter === "utang" && !utangAktif(t)) return false;
    if (cari && !(t.toko ?? "").toLowerCase().includes(cari) && !t.transaction_items.some((i) => i.nama_item.toLowerCase().includes(cari))) return false;
    return true;
  });
<<<<<<< HEAD
=======
  // Utang tertua di atas (spec riwayat: Filter utang toko); daftar sudah urut tanggal terbaru dulu.
  if (filter === "utang") daftar.reverse();
  const dataPekerjaanAnalisis = jobs.map((j) => ({
    id: j.id,
    pelanggan: j.pelanggan,
    perangkat: j.perangkat,
    status: j.status,
    tarif_jasa: j.tarif_jasa,
    harga_sparepart: j.harga_sparepart,
    tanggal_masuk: j.tanggal_masuk,
    tanggal_selesai: j.tanggal_selesai,
    sisa_tagihan: sisaTagihan(j, semua),
  }));
  const metodeBulanIni = ringkasMetode(semua, hari.slice(0, 7));
  const pribadiBulanIni = diambilPribadi(semua.filter((t) => t.tanggal.startsWith(hari.slice(0, 7))));
  const dataTransaksiAnalisis = daftar.map((t) => ({
    tanggal: t.tanggal,
    total: t.total,
    kategori: t.kategori,
    tipe: t.tipe,
    job_id: t.job_id,
    menunggu_konfirmasi: t.menunggu_konfirmasi,
    toko: t.toko,
  }));
>>>>>>> 6eccb487198b5161bd443314f01c080b7c271c7c

  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        <form role="search" className="flex flex-1 gap-2 lg:max-w-md">
          <input type="hidden" name="filter" value={filter} />
          <label className="sr-only" htmlFor="cari">
            Cari toko atau barang
          </label>
          <div className="relative flex-1">
            <Ikon nama="cari" className="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input id="cari" name="q" defaultValue={cari} placeholder="Cari toko atau barang…" className="input pl-10" />
          </div>
          <button className="tombol-utama">Cari</button>
        </form>
        <nav aria-label="Filter" className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
          {FILTER.map((f) => (
            <Link
              key={f.kunci}
              href={{ pathname: "/riwayat", query: { filter: f.kunci, ...(cari ? { q: cari } : {}) } }}
              aria-current={filter === f.kunci ? "true" : undefined}
              className={`shrink-0 rounded-full px-3.5 py-2 text-sm font-medium whitespace-nowrap ${filter === f.kunci ? "bg-brand text-white shadow-sm" : "bg-white text-slate-700 ring-1 ring-brand/15 hover:bg-brand-50"}`}
            >
              {f.label}
            </Link>
          ))}
        </nav>
      </div>

<<<<<<< HEAD
      <PanelEksporLaporan transaksi={daftar} semuaTransaksi={semua} jobs={jobs} hariIni={hari} />
=======
      <section aria-label="Uang bersih bulan ini per metode" className="space-y-1.5">
      <p className="text-xs font-semibold text-slate-600">Uang bersih bulan ini (masuk − keluar)</p>
      <dl className="grid grid-cols-2 gap-2">
        <div className="kartu py-3">
          <dt className="text-xs text-slate-500">Tunai <span className="sr-only">bulan ini</span></dt>
          <dd className="angka text-lg font-bold text-brand">{rupiah(metodeBulanIni.tunai)}</dd>
        </div>
        <div className="kartu py-3">
          <dt className="text-xs text-slate-500">Transfer/QRIS <span className="sr-only">bulan ini</span></dt>
          <dd className="angka text-lg font-bold text-brand">{rupiah(metodeBulanIni.nonTunai)}</dd>
        </div>
      </dl>
      {pribadiBulanIni > 0 && (
        <p className="flex items-center justify-between rounded-xl bg-white px-4 py-2.5 text-sm ring-1 ring-brand/10">
          <span className="text-slate-600">Diambil pribadi bulan ini</span>
          <span className="angka font-bold text-slate-900">{rupiah(pribadiBulanIni)}</span>
        </p>
      )}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
        <div className="lg:col-span-7">
          <PanelAnalisis
            key={`${filter}-${cari}-${daftar.length}`}
            pekerjaan={dataPekerjaanAnalisis}
            transaksi={dataTransaksiAnalisis}
            konteks={`Analisis ${daftar.length} transaksi aktif`}
          />
        </div>
        <div className="lg:col-span-5">
          <PanelEksporLaporan transaksi={daftar} semuaTransaksi={semua} jobs={jobs} hariIni={hari} />
        </div>
      </div>
>>>>>>> 6eccb487198b5161bd443314f01c080b7c271c7c

      {daftar.length ? (
        <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2 lg:gap-4">
          {daftar.map((t) => (
            <BarisTransaksi key={t.id} t={t} pekerjaan={opsiPekerjaan} kategoriTambahan={kategoriTambahan} />
          ))}
        </div>
      ) : (
        <Kosong ikon="daftar" judul={filter === "utang" ? "Tidak ada utang ke toko." : "Belum ada transaksi di sini"}>
          <Link href="/catat" className="tombol-utama w-full sm:w-auto">
            <Ikon nama="plus" /> Catat sekarang
          </Link>
        </Kosong>
      )}
    </>
  );
}
