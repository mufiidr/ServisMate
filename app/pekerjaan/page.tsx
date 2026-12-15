import Link from "next/link";
import { Suspense } from "react";
import { AksiPekerjaan } from "@/components/aksi-pekerjaan";
import { Ikon } from "@/components/ikon";
import { Judul, Kosong, LencanaStatus, Memuat } from "@/components/umum";
import { semuaPekerjaan, transaksiRingkas } from "@/lib/data";
import { labelUntung, namaPekerjaan, untungPekerjaan } from "@/lib/domain/pekerjaan";
import { tanggalId } from "@/lib/domain/uang";

export const metadata = { title: "Pekerjaan" };

export default function HalamanPekerjaan() {
  return (
    <>
      <Judul
        sub="Untung tiap servis dihitung otomatis"
        aksi={
          <Link href="/pekerjaan/baru" className="tombol-utama min-h-10 px-3 text-sm">
            <Ikon nama="plus" className="h-4 w-4" /> Baru
          </Link>
        }
      >
        Pekerjaan
      </Judul>
      <Suspense fallback={<Memuat />}>
        <Daftar />
      </Suspense>
    </>
  );
}

async function Daftar() {
  const [jobs, transaksi] = await Promise.all([semuaPekerjaan(), transaksiRingkas()]);
  if (!jobs.length)
    return (
      <Kosong ikon="kunci" judul="Belum ada pekerjaan">
        <p className="text-sm text-slate-600">Tekan &quot;Baru&quot; untuk mencatat servis pertama.</p>
      </Kosong>
    );
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 lg:gap-4">
      {jobs.map((j) => {
        const untung = untungPekerjaan(j, transaksi);
        return (
          <li key={j.id} className="kartu flex flex-col justify-between gap-3 transition hover:ring-brand/25">
            <Link href={`/pekerjaan/${j.id}`} className="block">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display font-bold text-slate-900">{namaPekerjaan(j)}</p>
                <LencanaStatus status={j.status} />
              </div>
              {j.kerusakan && <p className="mt-0.5 text-sm text-slate-600">{j.kerusakan}</p>}
              <div className="mt-3 flex items-center justify-between border-t border-dashed border-slate-200 pt-3 text-sm">
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Ikon nama="kalender" className="h-4 w-4" /> {tanggalId(j.tanggal_masuk)}
                </span>
                <span className={`angka font-bold ${untung < 0 ? "text-red-700" : "text-brand"}`}>{labelUntung(untung)}</span>
              </div>
            </Link>
            <AksiPekerjaan
              job={{
                id: j.id,
                pelanggan: j.pelanggan,
                no_hp: j.no_hp,
                perangkat: j.perangkat,
                kerusakan: j.kerusakan,
                tarif_jasa: j.tarif_jasa,
                status: j.status,
              }}
            />
          </li>
        );
      })}
    </ul>
  );
}
