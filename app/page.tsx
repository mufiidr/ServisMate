import Link from "next/link";
import { Suspense } from "react";
import { AngkaBergulir } from "@/components/angka-bergulir";
import { GrafikStatus } from "@/components/grafik-status";
import { Ikon, type NamaIkon } from "@/components/ikon";
import { KartuPertanyaan } from "@/components/kartu-pertanyaan";
import { PasangPwa } from "@/components/pasang-pwa";
import { TombolIsiContoh } from "@/components/tombol-contoh";
<<<<<<< HEAD
import { pertanyaanMenunggu, semuaPekerjaan, transaksiRingkas } from "@/lib/data";
import { hitungPeringatan, hitungRingkasanKeuntungan, namaPekerjaan, type RingkasanKeuntungan } from "@/lib/domain/pekerjaan";
import { hariIni, rupiah, tanggalId } from "@/lib/domain/uang";
=======
import { pemakaianStok, pertanyaanMenunggu, semuaPekerjaan, transaksiRingkas } from "@/lib/data";
import { hitungPeringatan, namaPekerjaan, sisaTagihan, STATUS_AKTIF, type Peringatan, type StatusPekerjaan } from "@/lib/domain/pekerjaan";
import { hariIni, rupiah, tanggalId } from "@/lib/domain/uang";
import { totalUtang } from "@/lib/domain/utang";
import { nomorWa, teksPengingatAmbil, urlWa } from "@/lib/domain/pesan-pelanggan";
>>>>>>> 6eccb487198b5161bd443314f01c080b7c271c7c

export default function Beranda() {
  return (
    <Suspense fallback={<KerangkaBeranda />}>
      <IsiBeranda />
    </Suspense>
  );
}

const PERINGATAN: Record<Peringatan["jenis"], { ikon: NamaIkon; warna: string }> = {
  piutang: { ikon: "dompet", warna: "bg-oranye-50 text-oranye-tua" },
  margin: { ikon: "peringatan", warna: "bg-kuning-50 text-oranye-tua" },
  tren: { ikon: "tren", warna: "bg-brand-50 text-brand" },
  utang: { ikon: "struk", warna: "bg-oranye-50 text-oranye-tua" },
  janji: { ikon: "kalender", warna: "bg-kuning-50 text-oranye-tua" },
  belum_diambil: { ikon: "kotak", warna: "bg-oranye-50 text-oranye-tua" },
};

async function IsiBeranda() {
  const [jobs, transaksi, pertanyaan, pakai] = await Promise.all([semuaPekerjaan(), transaksiRingkas(), pertanyaanMenunggu(), pemakaianStok()]);
  const hari = hariIni(); // setelah IO, agar tidak ikut prerender
<<<<<<< HEAD
  const belumLunas = jobs.filter((j) => j.status !== "dibayar");
  const hitung = (s: string) => jobs.filter((j) => j.status === s).length;
  const jumlah = { dikerjakan: hitung("dikerjakan"), selesai: hitung("selesai"), dibayar: hitung("dibayar") };
  const belumDibayar = jobs.filter((j) => j.status === "selesai").reduce((n, j) => n + j.tarif_jasa, 0);
  const keuntungan = hitungRingkasanKeuntungan(jobs, transaksi);
  const peringatan = hitungPeringatan(belumLunas, transaksi, hari);
  const opsiPekerjaan = belumLunas.map((j) => ({ id: j.id, nama: namaPekerjaan(j) }));
=======
  const belumLunas = jobs.filter((j) => (STATUS_AKTIF as readonly string[]).includes(j.status));
  const hitung = (...s: StatusPekerjaan[]) => jobs.filter((j) => s.includes(j.status)).length;
  const jumlah = {
    dikerjakan: hitung("diterima", "dikerjakan", "menunggu_sparepart"),
    selesai: hitung("selesai"),
    dibayar: hitung("dibayar"),
  };
  const belumDibayar = jobs.filter((j) => j.status === "selesai").reduce((n, j) => n + Math.max(sisaTagihan(j, transaksi), 0), 0);
  const peringatan = hitungPeringatan(belumLunas, transaksi, hari, pakai);
  const utang = totalUtang(transaksi);
  // Tautan "Ingatkan via WA" untuk barang belum diambil; hanya bila no. HP terisi (spec beranda-peringatan).
  const waPengingat = (jobId?: string) => {
    const j = jobs.find((x) => x.id === jobId);
    if (!j?.tanggal_selesai || !nomorWa(j.no_hp)) return null;
    const teks = teksPengingatAmbil({
      pelanggan: j.pelanggan, perangkat: j.perangkat, tanggalSelesai: j.tanggal_selesai, belumDibayar: Math.max(sisaTagihan(j, transaksi), 0),
    });
    return urlWa(j.no_hp, teks);
  };
  const opsiPekerjaan = belumLunas.map((j) => ({ id: j.id, nama: namaPekerjaan(j) }));
  const dataPekerjaanAnalisis = jobs.map((j) => ({
    id: j.id,
    pelanggan: j.pelanggan,
    perangkat: j.perangkat,
    status: j.status,
    tarif_jasa: j.tarif_jasa,
    harga_sparepart: j.harga_sparepart,
    tanggal_masuk: j.tanggal_masuk,
    tanggal_selesai: j.tanggal_selesai,
    sisa_tagihan: sisaTagihan(j, transaksi),
  }));
>>>>>>> 6eccb487198b5161bd443314f01c080b7c271c7c

  return (
    <>
      <Hero
        tanggal={tanggalId(hari)}
        belumDibayar={belumDibayar}
        menungguBayar={jumlah.selesai}
        aktif={jumlah.dikerjakan}
        keuntungan={keuntungan}
      />

      {jobs.length === 0 ? (
        <div className="space-y-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
          <div className="space-y-5 lg:col-span-7">
            <section className="kartu space-y-4 p-6 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand">
                <Ikon nama="kunci" className="h-7 w-7" />
              </span>
              <div>
                <p className="font-display text-lg font-bold">Belum ada pekerjaan servis</p>
                <p className="mt-1 text-sm text-slate-600">Tambah pekerjaan pertama, atau isi data contoh untuk mencoba ServisMate.</p>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Link href="/pekerjaan/baru" className="tombol-utama w-full">
                  <Ikon nama="plus" /> Tambah Pekerjaan
                </Link>
                <TombolIsiContoh />
              </div>
            </section>
          </div>
          <div className="space-y-5 lg:col-span-5">
            <PasangPwa ringkas />
          </div>
        </div>
      ) : pertanyaan.length > 0 || peringatan.length > 0 ? (
        <div className="space-y-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
          <div className="space-y-5 lg:col-span-7">
            {pertanyaan.length > 0 && (
              <section className="space-y-3">
                <h2 className="judul-bagian">Agen menunggu jawabanmu</h2>
                {pertanyaan.map((q) => (
                  <KartuPertanyaan key={q.id} q={q} pekerjaan={opsiPekerjaan} />
                ))}
              </section>
            )}

            {peringatan.length > 0 && (
              <section className="space-y-3">
                <h2 className="judul-bagian">Peringatan</h2>
                <ul className="kartu divide-y divide-slate-100 p-0">
                  {peringatan.map((p) => {
                    const wa = p.jenis === "belum_diambil" ? waPengingat(p.jobId) : null;
                    return (
                    <li key={p.pesan}>
                      <Link href={p.jobId ? `/pekerjaan/${p.jobId}` : p.jenis === "utang" ? "/riwayat?filter=utang" : "/riwayat"} className="flex items-center gap-3 p-4 text-sm hover:bg-latar/60">
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${PERINGATAN[p.jenis].warna}`}>
                          <Ikon nama={PERINGATAN[p.jenis].ikon} className="h-[18px] w-[18px]" />
                        </span>
                        <span className="flex-1 text-slate-800">{p.pesan}</span>
                        <Ikon nama="kanan" className="h-4 w-4 shrink-0 text-slate-400" />
                      </Link>
                      {wa && (
                        <div className="px-4 pb-4 pl-16">
                          <a href={wa} target="_blank" rel="noopener noreferrer" className="tombol min-h-11 bg-emerald-600 px-4 text-sm text-white shadow-sm hover:bg-emerald-700">
                            <Ikon nama="whatsapp" className="h-4 w-4" /> Ingatkan via WA
                          </a>
                        </div>
                      )}
                    </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </div>

          <div className="space-y-5 lg:col-span-5">
            {utang > 0 && (
              <Link href="/riwayat?filter=utang" className="kartu flex items-center gap-3 p-4 hover:bg-latar/60">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-oranye-50 text-oranye-tua">
                  <Ikon nama="struk" className="h-5 w-5" />
                </span>
                <span className="flex-1">
                  <span className="block text-sm text-slate-600">Utang ke toko</span>
                  <span className="angka block text-lg font-bold text-slate-900">{rupiah(utang)}</span>
                </span>
                <Ikon nama="kanan" className="h-4 w-4 shrink-0 text-slate-400" />
              </Link>
            )}
            <GrafikStatus jumlah={jumlah} />
            <PasangPwa ringkas />
          </div>
        </div>
      ) : (
        <div className="space-y-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
          <div className="lg:col-span-7">
            <GrafikStatus jumlah={jumlah} />
          </div>
          <div className="lg:col-span-5">
            <PasangPwa ringkas />
          </div>
        </div>
      )}
    </>
  );
}

function Hero({
  tanggal,
  belumDibayar,
  menungguBayar,
  aktif,
  keuntungan,
}: {
  tanggal: string;
  belumDibayar: number;
  menungguBayar: number;
  aktif: number;
  keuntungan: RingkasanKeuntungan;
}) {
  const kasNegatif = keuntungan.labaKas < 0;

  return (
<<<<<<< HEAD
    <section className="pola-gelap hiasan-sirkuit -mx-4 -mt-4 rounded-b-[28px] px-5 pt-2 pb-5 lg:mx-0 lg:mt-0 lg:flex lg:items-center lg:justify-between lg:gap-6 lg:rounded-3xl lg:px-7 lg:py-6">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium tracking-wide text-white/70">Ringkasan · {tanggal}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-3.5 lg:mt-2.5 lg:justify-start">
          <Link href="/pekerjaan" className="min-w-0">
            <p className="text-sm text-white/80">Belum dibayar pelanggan</p>
            <p className="angka truncate text-[1.95rem] leading-tight font-bold xl:text-[2.25rem]">
=======
    <section className="pola-gelap hiasan-sirkuit -mx-4 -mt-4 rounded-b-[28px] px-5 pt-2 pb-5 md:mx-0 md:mt-0 md:flex md:items-center md:justify-between md:gap-8 md:rounded-3xl md:px-7 md:py-6 lg:px-7">
      <div className="min-w-0">
        <p className="text-xs font-medium tracking-wide text-white/70">Ringkasan · {tanggal}</p>
        <div className="mt-3 flex items-end justify-between gap-4 md:mt-2 md:justify-start md:gap-6">
          <Link href="/pekerjaan" className="min-w-0">
            <p className="text-sm text-white/80">Belum dibayar pelanggan</p>
            <p className="angka truncate text-[2.1rem] leading-tight font-bold md:text-[2.4rem]">
>>>>>>> 6eccb487198b5161bd443314f01c080b7c271c7c
              <AngkaBergulir nilai={belumDibayar} format="rupiah" />
            </p>
            <p className="text-xs text-kuning">{menungguBayar} pekerjaan menunggu pembayaran</p>
          </Link>
<<<<<<< HEAD

          <Link href="/pekerjaan" className="shrink-0 rounded-2xl bg-white/10 px-3.5 py-2 text-center ring-1 ring-white/15 hover:bg-white/15 sm:order-last">
=======
          <Link href="/pekerjaan" className="min-w-[7.5rem] shrink-0 rounded-2xl bg-white/10 px-4 py-2.5 text-center ring-1 ring-white/15 hover:bg-white/15">
>>>>>>> 6eccb487198b5161bd443314f01c080b7c271c7c
            <p className="angka text-2xl font-bold">
              <AngkaBergulir nilai={aktif} format="angka" />
            </p>
            <p className="text-[11px] text-white/80">sedang dikerjakan</p>
          </Link>

          <Link
            href="/riwayat"
            className="w-full min-w-0 border-t border-white/15 pt-3 sm:w-auto sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5"
          >
            <p className="text-sm text-white/80">
              {kasNegatif ? "Rugi kas bersih" : "Keuntungan bersih (kas)"}
            </p>
            <p className={`angka truncate text-[1.95rem] leading-tight font-bold xl:text-[2.25rem] ${kasNegatif ? "text-rose-300" : "text-emerald-300"}`}>
              <AngkaBergulir nilai={keuntungan.labaKas} format="rupiah" />
            </p>
            <p className="flex flex-wrap items-center gap-x-2 text-xs text-white/75">
              <span>Untung kerja {rupiah(keuntungan.untungPekerjaan)}</span>
              <span aria-hidden>·</span>
              <span>Masuk {rupiah(keuntungan.pemasukan)}</span>
              <span aria-hidden>·</span>
              <span>Keluar {rupiah(keuntungan.pengeluaran)}</span>
            </p>
          </Link>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 md:mt-0 md:w-80 md:shrink-0">
        <Link href="/catat?tab=foto" className="tombol-aksen min-h-12 whitespace-nowrap">
          <Ikon nama="kamera" /> Foto Struk
        </Link>
        <Link href="/catat?tab=chat" className="tombol min-h-12 whitespace-nowrap bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/15">
          <Ikon nama="mikrofon" /> Catat Suara
        </Link>
      </div>
    </section>
  );
}

function KerangkaBeranda() {
  return (
    <>
      <section className="pola-gelap hiasan-sirkuit -mx-4 -mt-4 space-y-3 rounded-b-[28px] px-5 pt-2 pb-5 lg:mx-0 lg:mt-0 lg:rounded-3xl lg:px-7 lg:py-6" aria-busy>
        <div className="h-3 w-32 animate-pulse rounded bg-white/15" />
        <div className="h-10 w-48 animate-pulse rounded-lg bg-white/15" />
        <div className="grid grid-cols-2 gap-3 pt-2 lg:max-w-sm">
          <div className="h-12 animate-pulse rounded-xl bg-white/15" />
          <div className="h-12 animate-pulse rounded-xl bg-white/15" />
        </div>
      </section>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="kerangka h-32 lg:col-span-7" />
        <div className="kerangka h-32 lg:col-span-5" />
      </div>
      <span className="sr-only" role="status">
        Memuat…
      </span>
    </>
  );
}
