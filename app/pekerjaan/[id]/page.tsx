import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AksiPekerjaan } from "@/components/aksi-pekerjaan";
import { Ikon } from "@/components/ikon";
import { PanelGaransi } from "@/components/panel-garansi";
import { PanelNotaWa } from "@/components/panel-nota-wa";
import { TombolStatus } from "@/components/tombol-status";
import { BarisTransaksi, Kosong, LencanaStatus, Memuat } from "@/components/umum";
import { kategoriKustom, klaimGaransi, satuPekerjaan, semuaPekerjaan, transaksi } from "@/lib/data";
import { labelUntung, namaPekerjaan, pengeluaranPekerjaan, untungPekerjaan } from "@/lib/domain/pekerjaan";
import { rupiah, tanggalId } from "@/lib/domain/uang";

export default function DetailPekerjaan({ params }: PageProps<"/pekerjaan/[id]">) {
  return (
    <Suspense fallback={<Memuat />}>
      <Isi params={params} />
    </Suspense>
  );
}

async function Isi({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [job, daftar, klaim, semuaJobs, kustom] = await Promise.all([
    satuPekerjaan(id),
    transaksi({ jobId: id }),
    klaimGaransi(id),
    semuaPekerjaan(),
    kategoriKustom(),
  ]);
  if (!job) notFound();
  const opsiPekerjaan = semuaJobs.map((j) => ({ id: j.id, nama: namaPekerjaan(j) }));
  const kategoriTambahan = {
    keluar: kustom.filter((k) => k.tipe === "keluar").map((k) => k.name),
    masuk: kustom.filter((k) => k.tipe === "masuk").map((k) => k.name),
  };
  const keluar = pengeluaranPekerjaan(job.id, daftar);
  const untung = untungPekerjaan(job, daftar);
  const itemSparepart = daftar
    .filter((t) => t.tipe === "keluar" && !t.menunggu_konfirmasi)
    .map((t) => ({
      nama: t.transaction_items[0]?.nama_item || t.toko || t.kategori,
      subtotal: t.total,
    }));

  return (
    <>
      <section className="pola-gelap hiasan-sirkuit -mx-4 -mt-4 rounded-b-[28px] px-5 pt-1 pb-5 lg:mx-0 lg:mt-0 lg:grid lg:grid-cols-12 lg:items-center lg:gap-6 lg:rounded-3xl lg:px-7 lg:py-6">
        <div className="lg:col-span-7">
          <Link href="/pekerjaan" className="inline-flex items-center gap-1 text-sm font-medium text-white/80 hover:text-white">
            <Ikon nama="kiri" className="h-4 w-4" /> Semua pekerjaan
          </Link>
          <div className="mt-3 flex items-start justify-between gap-3">
            <h1 className="font-display text-2xl leading-tight font-bold">{namaPekerjaan(job)}</h1>
            <LencanaStatus status={job.status} />
          </div>
          {job.kerusakan && <p className="mt-1 text-white/85">{job.kerusakan}</p>}
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/70">
            <span className="flex items-center gap-1">
              <Ikon nama="kalender" className="h-3.5 w-3.5" /> Masuk {tanggalId(job.tanggal_masuk)}
            </span>
            {job.tanggal_selesai && <span>Selesai {tanggalId(job.tanggal_selesai)}</span>}
            {job.garansi_hingga && (
              <span className="flex items-center gap-1 text-kuning">
                <Ikon nama="garansi" className="h-3.5 w-3.5" /> Garansi s/d {tanggalId(job.garansi_hingga)}
              </span>
            )}
            {job.no_hp && <span>{job.no_hp}</span>}
          </p>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-white/10 p-3 ring-1 ring-white/15 lg:col-span-5 lg:mt-0 lg:p-4">
          <div>
            <dt className="text-xs text-white/70">Tarif jasa</dt>
            <dd className="angka text-lg font-bold">{rupiah(job.tarif_jasa)}</dd>
          </div>
          <div>
            <dt className="text-xs text-white/70">Pengeluaran</dt>
            <dd className="angka text-lg font-bold">−{rupiah(keluar)}</dd>
          </div>
          <div className="col-span-2 border-t border-white/15 pt-2">
            <dt className="text-xs text-white/70">Hasil bersih</dt>
            <dd className={`angka text-2xl font-bold ${untung < 0 ? "text-red-300" : "text-kuning"}`}>{labelUntung(untung)}</dd>
          </div>
        </dl>
      </section>

      <div className="space-y-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
        <div className="space-y-5 lg:col-span-7">
          <TombolStatus jobId={job.id} status={job.status} />

          <section className="kartu space-y-2" aria-label="Kelola pekerjaan">
            <p className="text-xs font-semibold text-slate-600">Kelola data pekerjaan</p>
            <AksiPekerjaan
              job={{
                id: job.id,
                pelanggan: job.pelanggan,
                no_hp: job.no_hp,
                perangkat: job.perangkat,
                kerusakan: job.kerusakan,
                tarif_jasa: job.tarif_jasa,
                status: job.status,
              }}
              keDaftarSetelahHapus
            />
          </section>

          <section className="space-y-3">
            <h2 className="judul-bagian">Transaksi pekerjaan ini</h2>
            {daftar.length ? (
              daftar.map((t) => (
                <BarisTransaksi key={t.id} t={t} pekerjaan={opsiPekerjaan} kategoriTambahan={kategoriTambahan} />
              ))
            ) : (
              <Kosong ikon="struk" judul="Belum ada transaksi">
                <p className="text-sm text-slate-600">Foto struk atau catat cepat, lalu kaitkan ke pekerjaan ini.</p>
              </Kosong>
            )}
          </section>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <PanelNotaWa
            pelanggan={job.pelanggan}
            noHp={job.no_hp}
            perangkat={job.perangkat}
            kerusakan={job.kerusakan}
            status={job.status}
            tarifJasa={job.tarif_jasa}
            garansiHingga={job.garansi_hingga ?? null}
            itemSparepart={itemSparepart}
          />

          <PanelGaransi jobId={job.id} garansiHingga={job.garansi_hingga ?? null} klaim={klaim} />
        </div>
      </div>
    </>
  );
}
