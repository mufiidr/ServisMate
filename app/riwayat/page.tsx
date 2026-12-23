import Link from "next/link";
import { Suspense } from "react";
import { Ikon } from "@/components/ikon";
import { PanelEksporLaporan } from "@/components/panel-ekspor-laporan";
import { Kosong } from "@/components/kosong";
import { BarisTransaksi, FormCari, Judul, Memuat, NavFilter, TanpaHasil } from "@/components/umum";
import { kategoriKustom, semuaPekerjaan, transaksi } from "@/lib/data";
import { angkaLaporan, barisCsv } from "@/lib/domain/laporan";
import { namaPekerjaan } from "@/lib/domain/pekerjaan";
import { diambilPribadi, hariIni, ringkasMetode, rupiah } from "@/lib/domain/uang";
import { totalUtang, utangAktif } from "@/lib/domain/utang";

export const metadata = { title: "Riwayat" };

const FILTER = [
  { kunci: "semua", label: "Semua" },
  { kunci: "dicek", label: "Perlu Dicek" },
  { kunci: "hari", label: "Hari Ini" },
  { kunci: "bulan", label: "Bulan Ini" },
  { kunci: "utang", label: "Utang Toko" },
] as const;

const TAMPIL = 100;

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
  const cari = typeof sp.q === "string" ? sp.q.trim() : "";
  const kata = cari.toLowerCase();
  const tampil = Math.max(TAMPIL, Number(sp.tampil) || 0);
  // shortcut: filter & cari di memori atas semua transaksi; pindahkan ke query bila riwayat > beberapa ribu baris.
  const [semua, jobs, kustom] = await Promise.all([transaksi(), semuaPekerjaan(), kategoriKustom()]);
  const utang = totalUtang(semua);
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
    if (kata && !(t.toko ?? "").toLowerCase().includes(kata) && !t.transaction_items.some((i) => i.nama_item.toLowerCase().includes(kata))) return false;
    return true;
  });
  // Utang tertua di atas (spec riwayat: Filter utang toko); daftar sudah urut tanggal terbaru dulu.
  if (filter === "utang") daftar.reverse();
  const metodeBulanIni = ringkasMetode(semua, hari.slice(0, 7));
  const pribadiBulanIni = diambilPribadi(semua.filter((t) => t.tanggal.startsWith(hari.slice(0, 7))));

  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        <FormCari label="Cari toko atau barang" cari={cari} filter={filter} />
        <NavFilter pilihan={FILTER} aktif={filter} path="/riwayat" query={cari ? { q: cari } : undefined} />
      </div>

      {filter === "utang" && utang > 0 && (
        <p className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-2.5 text-sm ring-1 ring-brand/10">
          <span className="text-slate-600">Total utang ke toko</span>{" "}
          <span className="angka font-bold text-oranye-tua">{rupiah(utang)}</span>
        </p>
      )}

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

      <PanelEksporLaporan csv={barisCsv(daftar)} angka={angkaLaporan(jobs, semua, hari.slice(0, 7))} hariIni={hari} />

      {daftar.length ? (
        <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2 lg:gap-4">
          {daftar.slice(0, tampil).map((t) => (
            <BarisTransaksi key={t.id} t={t} pekerjaan={opsiPekerjaan} kategoriTambahan={kategoriTambahan} />
          ))}
        </div>
      ) : cari ? (
        <TanpaHasil cari={cari} hapus={`/riwayat?filter=${filter}`} />
      ) : (
        <Kosong ikon="daftar" judul={filter === "utang" ? "Tidak ada utang ke toko." : "Belum ada transaksi di sini"}>
          <Link href="/catat" className="tombol-utama w-full sm:w-auto">
            <Ikon nama="plus" /> Catat sekarang
          </Link>
        </Kosong>
      )}
      {daftar.length > tampil && (
        <Link
          href={{ pathname: "/riwayat", query: { filter, ...(cari && { q: cari }), tampil: tampil + TAMPIL } }}
          scroll={false}
          className="tombol-garis w-full"
        >
          Tampilkan lebih banyak ({daftar.length - tampil} lagi)
        </Link>
      )}
    </>
  );
}
