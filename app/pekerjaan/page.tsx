import Link from "next/link";
import { Suspense } from "react";
import { Ikon } from "@/components/ikon";
import { Kosong } from "@/components/kosong";
import { FormCari, Judul, LencanaStatus, Memuat, NavFilter, TanpaHasil } from "@/components/umum";
import { pemakaianStok, semuaPekerjaan, transaksiRingkas } from "@/lib/data";
import { cocokCari, janjiAktif, labelUntung, namaPekerjaan, STATUS_AKTIF, untungPekerjaan } from "@/lib/domain/pekerjaan";
import { ringkasKeuangan } from "@/lib/domain/ringkasan";
import { rupiah, tanggalId } from "@/lib/domain/uang";

export const metadata = { title: "Pekerjaan" };

const FILTER = [
  { kunci: "aktif", label: "Aktif" },
  { kunci: "selesai", label: "Selesai" },
  { kunci: "semua", label: "Semua" },
] as const;

export default function HalamanPekerjaan({ searchParams }: PageProps<"/pekerjaan">) {
  return (
    <>
      <Judul
        sub="Untung tiap servis dihitung otomatis"
        aksi={
          <Link href="/pekerjaan/baru" className="tombol-utama px-3 text-sm">
            <Ikon nama="plus" className="h-4 w-4" /> Baru
          </Link>
        }
      >
        Pekerjaan
      </Judul>
      <Suspense fallback={<Memuat />}>
        <Daftar searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Daftar({ searchParams }: Pick<PageProps<"/pekerjaan">, "searchParams">) {
  const [sp, jobs, transaksi, pakai] = await Promise.all([searchParams, semuaPekerjaan(), transaksiRingkas(), pemakaianStok()]);
  if (!jobs.length)
    return (
      <Kosong ikon="kunci" judul="Belum ada pekerjaan">
        <p className="text-sm text-slate-600">Tekan &quot;Baru&quot; untuk mencatat servis pertama.</p>
      </Kosong>
    );
  const filter = FILTER.find((f) => f.kunci === sp.filter)?.kunci ?? "aktif";
  const cari = typeof sp.q === "string" ? sp.q.trim() : "";
  const daftar = jobs
    .filter((j) => filter === "semua" || (STATUS_AKTIF as readonly string[]).includes(j.status) === (filter === "aktif"))
    .filter((j) => cocokCari(j, cari));
  const belumDibayar = ringkasKeuangan({ jobs, transaksi }).piutang;
  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        <FormCari label="Cari nama atau perangkat" cari={cari} filter={filter} />
        <NavFilter pilihan={FILTER} aktif={filter} path="/pekerjaan" query={cari ? { q: cari } : undefined} />
      </div>
      {filter === "aktif" && !cari && belumDibayar > 0 && (
        <p className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-2.5 text-sm ring-1 ring-brand/10">
          <span className="text-slate-600">Belum dibayar pelanggan</span>{" "}
          <span className="angka font-bold text-oranye-tua">{rupiah(belumDibayar)}</span>
        </p>
      )}
      {daftar.length === 0 && cari && (
        <TanpaHasil
          cari={cari}
          hapus={`/pekerjaan?filter=${filter}`}
          semua={filter === "semua" ? undefined : { href: `/pekerjaan?filter=semua&q=${encodeURIComponent(cari)}`, label: "Cari di semua pekerjaan" }}
        />
      )}
      {daftar.length === 0 && !cari && (
        <Kosong ikon="kunci" judul={filter === "aktif" ? "Tidak ada pekerjaan aktif" : "Belum ada pekerjaan selesai"}>
          <Link href="/pekerjaan/baru" className="tombol-utama w-full sm:w-auto">
            <Ikon nama="plus" /> Pekerjaan Baru
          </Link>
        </Kosong>
      )}
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 lg:gap-4">
        {daftar.map((j) => {
          const untung = untungPekerjaan(j, transaksi, pakai);
          return (
            <li key={j.id} className="kartu p-0 transition hover:ring-brand/25">
              <Link href={`/pekerjaan/${j.id}`} className="block p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display font-bold text-slate-900">{namaPekerjaan(j)}</p>
                  <LencanaStatus status={j.status} />
                </div>
                {j.kerusakan && <p className="mt-0.5 text-sm text-slate-600">{j.kerusakan}</p>}
                {j.janji_selesai && janjiAktif(j.status) && <p className="mt-1 text-sm font-medium text-oranye-tua">Jadwal ambil {tanggalId(j.janji_selesai)}</p>}
                <div className="mt-3 flex items-center justify-between border-t border-dashed border-slate-200 pt-3 text-sm">
                  <span className="flex items-center gap-1.5 text-slate-500">
                    <Ikon nama="kalender" className="h-4 w-4" /> {tanggalId(j.tanggal_masuk)}
                  </span>
                  <span className={`angka font-bold ${untung < 0 ? "text-red-700" : "text-brand"}`}>{labelUntung(untung)}</span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
