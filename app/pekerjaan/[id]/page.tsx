import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AksiPekerjaan } from "@/components/aksi-pekerjaan";
import { Ikon } from "@/components/ikon";
import { PanelGaransi } from "@/components/panel-garansi";
import { PESAN_FOTO_GAGAL } from "@/components/isian-tanda-terima";
import { PanelNotaWa } from "@/components/panel-nota-wa";
import { PanelPembayaran } from "@/components/panel-pembayaran";
import { PanelStokPekerjaan } from "@/components/panel-stok-pekerjaan";
import { PanelTandaTerima } from "@/components/panel-tanda-terima";
import { TombolStatus } from "@/components/tombol-status";
import { Kosong } from "@/components/kosong";
import { BarisTransaksi, LencanaStatus, Memuat } from "@/components/umum";
import { kategoriKustom, klaimGaransi, pemakaianStok, satuPekerjaan, semuaPekerjaan, semuaStok, transaksi, urlFotoPerangkat } from "@/lib/data";
import { janjiAktif, labelUntung, modalStokPekerjaan, namaPekerjaan, pengeluaranPekerjaan, sudahDibayar, totalTagihan, untungPekerjaan } from "@/lib/domain/pekerjaan";
import { rupiah, tanggalId } from "@/lib/domain/uang";

export default function DetailPekerjaan({ params, searchParams }: PageProps<"/pekerjaan/[id]">) {
  return (
    <Suspense fallback={<Memuat />}>
      <Isi params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Isi({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [job, daftar, klaim, semuaJobs, kustom, pakai, stok] = await Promise.all([
    satuPekerjaan(id),
    transaksi({ jobId: id }),
    klaimGaransi(id),
    semuaPekerjaan(),
    kategoriKustom(),
    pemakaianStok(id),
    semuaStok(),
  ]);
  if (!job) notFound();
  const fotoUrl = await urlFotoPerangkat(job.foto_perangkat);
  const opsiPekerjaan = semuaJobs.map((j) => ({ id: j.id, nama: namaPekerjaan(j) }));
  const kategoriTambahan = {
    keluar: kustom.filter((k) => k.tipe === "keluar").map((k) => k.name),
    masuk: kustom.filter((k) => k.tipe === "masuk").map((k) => k.name),
  };
  // Pengeluaran di ringkasan = kas terkait + modal stok, agar tagihan − pengeluaran = untung.
  const keluar = pengeluaranPekerjaan(job.id, daftar) + modalStokPekerjaan(job.id, pakai);
  const untung = untungPekerjaan(job, daftar, pakai);
  const dibayar = sudahDibayar(job.id, daftar);
  const sisa = totalTagihan(job) - dibayar;
  // Hanya nama item yang masuk nota: harga modal dan nama toko tidak ikut (spec nota-pelanggan).
  const namaSparepart = daftar
    .filter((t) => t.tipe === "keluar" && !t.menunggu_konfirmasi && t.kategori === "Sparepart")
    .flatMap((t) => t.transaction_items.map((i) => i.nama_item));

  return (
    <>
      <section className="pola-gelap hiasan-sirkuit -mx-4 -mt-4 rounded-b-[28px] px-5 pt-1 pb-5 lg:mx-0 lg:mt-0 lg:grid lg:grid-cols-12 lg:items-center lg:gap-6 lg:rounded-3xl lg:px-7 lg:py-6">
        <div className="lg:col-span-7">
          <Link href="/pekerjaan" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-white/80 hover:text-white">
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
            {job.janji_selesai && janjiAktif(job.status) && <span className="font-semibold text-kuning">Jadwal ambil {tanggalId(job.janji_selesai)}</span>}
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
            <dt className="text-xs text-white/70">Jasa</dt>
            <dd className="angka text-lg font-bold">{rupiah(job.tarif_jasa)}</dd>
          </div>
          <div>
            <dt className="text-xs text-white/70">Spare Part</dt>
            <dd className="angka text-lg font-bold">{rupiah(job.harga_sparepart)}</dd>
          </div>
          <div>
            <dt className="text-xs text-white/70">Total tagihan</dt>
            <dd className="angka text-lg font-bold">{rupiah(totalTagihan(job))}</dd>
          </div>
          <div>
            <dt className="text-xs text-white/70">Pengeluaran</dt>
            <dd className="angka text-lg font-bold">−{rupiah(keluar)}</dd>
          </div>
          {dibayar > 0 && (
            <>
              <div>
                <dt className="text-xs text-white/70">Sudah dibayar</dt>
                <dd className="angka text-lg font-bold">{rupiah(dibayar)}</dd>
              </div>
              {/* Pekerjaan batal: kelebihan DP sudah dikembalikan, jadi sisa tidak relevan. */}
              {job.status !== "batal" && (
                <div>
                  <dt className="text-xs text-white/70">Sisa tagihan</dt>
                  <dd className="angka text-lg font-bold">{rupiah(Math.max(sisa, 0))}</dd>
                </div>
              )}
            </>
          )}
          <div className="col-span-2 border-t border-white/15 pt-2">
            <dt className="text-xs text-white/70">Hasil bersih</dt>
            <dd className={`angka text-2xl font-bold ${untung < 0 ? "text-red-300" : "text-kuning"}`}>{labelUntung(untung)}</dd>
          </div>
        </dl>
      </section>

      <div className="space-y-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
        <div className="space-y-5 lg:col-span-7">
          {sp.foto === "gagal" && !job.foto_perangkat && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800 ring-1 ring-red-200">
              {PESAN_FOTO_GAGAL}
            </p>
          )}
          <TombolStatus jobId={job.id} status={job.status} sisa={sisa} />
          <PanelPembayaran jobId={job.id} sisa={sisa} bisaBayar={job.status !== "dibayar" && job.status !== "batal"} />
          <PanelStokPekerjaan jobId={job.id} pemakaian={pakai} stok={stok} bisaUbah={job.status !== "dibayar" && job.status !== "batal"} />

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
                harga_sparepart: job.harga_sparepart,
                status: job.status,
                merek_tipe: job.merek_tipe,
                nomor_seri: job.nomor_seri,
                kelengkapan: job.kelengkapan,
                kondisi_awal: job.kondisi_awal,
                janji_selesai: job.janji_selesai,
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
                <p className="text-sm text-slate-600">Foto struk atau isi manual, lalu kaitkan ke pekerjaan ini.</p>
              </Kosong>
            )}
          </section>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <PanelTandaTerima
            noHp={job.no_hp}
            fotoUrl={fotoUrl}
            pelanggan={job.pelanggan}
            perangkat={job.perangkat}
            kerusakan={job.kerusakan}
            tanggalMasuk={job.tanggal_masuk}
            merekTipe={job.merek_tipe}
            nomorSeri={job.nomor_seri}
            kelengkapan={job.kelengkapan}
            kondisiAwal={job.kondisi_awal}
            janjiSelesai={job.janji_selesai}
          />

          <PanelNotaWa
            pelanggan={job.pelanggan}
            noHp={job.no_hp}
            perangkat={job.perangkat}
            kerusakan={job.kerusakan}
            status={job.status}
            tarifJasa={job.tarif_jasa}
            hargaSparepart={job.harga_sparepart}
            garansiHingga={job.garansi_hingga ?? null}
            namaSparepart={namaSparepart}
            sudahDibayar={dibayar}
          />

          <PanelGaransi jobId={job.id} garansiHingga={job.garansi_hingga ?? null} klaim={klaim} />
        </div>
      </div>
    </>
  );
}
