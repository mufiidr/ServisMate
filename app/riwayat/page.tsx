import Link from "next/link";
import { Suspense } from "react";
import { Ikon } from "@/components/ikon";
<<<<<<< HEAD
import { PanelAnalisis } from "@/components/panel-analisis";
import { BarisTransaksi, Judul, Kosong, Memuat } from "@/components/umum";
import { semuaPekerjaan, transaksi } from "@/lib/data";
=======
import { BarisTransaksi, Judul, Kosong, Memuat } from "@/components/umum";
import { transaksi } from "@/lib/data";
>>>>>>> 8e5e9697814c991b961e7efe1bcb2b6e3d7d8393
import { hariIni } from "@/lib/domain/uang";

export const metadata = { title: "Riwayat" };

const FILTER = [
  { kunci: "semua", label: "Semua" },
  { kunci: "dicek", label: "Perlu Dicek" },
  { kunci: "hari", label: "Hari Ini" },
  { kunci: "bulan", label: "Bulan Ini" },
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
<<<<<<< HEAD
  const [semua, jobs] = await Promise.all([transaksi(), semuaPekerjaan()]);
=======
  const semua = await transaksi();
>>>>>>> 8e5e9697814c991b961e7efe1bcb2b6e3d7d8393
  const hari = hariIni(); // setelah IO, agar tidak ikut prerender
  const daftar = semua.filter((t) => {
    if (filter === "dicek" && t.status !== "perlu_dicek") return false;
    if (filter === "hari" && t.tanggal !== hari) return false;
    if (filter === "bulan" && t.tanggal.slice(0, 7) !== hari.slice(0, 7)) return false;
    if (cari && !(t.toko ?? "").toLowerCase().includes(cari) && !t.transaction_items.some((i) => i.nama_item.toLowerCase().includes(cari))) return false;
    return true;
  });
<<<<<<< HEAD
  const dataPekerjaanAnalisis = jobs.map((j) => ({
    id: j.id,
    pelanggan: j.pelanggan,
    perangkat: j.perangkat,
    status: j.status,
    tarif_jasa: j.tarif_jasa,
    tanggal_masuk: j.tanggal_masuk,
    tanggal_selesai: j.tanggal_selesai,
  }));
  const dataTransaksiAnalisis = daftar.map((t) => ({
    tanggal: t.tanggal,
    total: t.total,
    kategori: t.kategori,
    tipe: t.tipe,
    job_id: t.job_id,
    menunggu_konfirmasi: t.menunggu_konfirmasi,
    toko: t.toko,
  }));
=======
>>>>>>> 8e5e9697814c991b961e7efe1bcb2b6e3d7d8393

  return (
    <>
      <form role="search" className="flex gap-2">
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
            className={`shrink-0 rounded-full px-3 py-2 text-sm font-medium ${filter === f.kunci ? "bg-brand text-white shadow-sm" : "bg-white text-slate-700 ring-1 ring-brand/15 hover:bg-brand-50"}`}
          >
            {f.label}
          </Link>
        ))}
      </nav>
<<<<<<< HEAD
      <PanelAnalisis
        key={`${filter}-${cari}-${daftar.length}`}
        pekerjaan={dataPekerjaanAnalisis}
        transaksi={dataTransaksiAnalisis}
        konteks={`Analisis ${daftar.length} transaksi aktif`}
      />
=======
>>>>>>> 8e5e9697814c991b961e7efe1bcb2b6e3d7d8393
      {daftar.length ? (
        <div className="space-y-3">
          {daftar.map((t) => (
            <BarisTransaksi key={t.id} t={t} />
          ))}
        </div>
      ) : (
        <Kosong ikon="daftar" judul="Belum ada transaksi di sini">
          <Link href="/catat" className="tombol-utama w-full">
            <Ikon nama="plus" /> Catat sekarang
          </Link>
        </Kosong>
      )}
    </>
  );
}
