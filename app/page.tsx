import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { BannerAkun, PopupAkun } from "@/components/ajakan-akun";
import { AngkaBergulir } from "@/components/angka-bergulir";
import { GrafikStatus } from "@/components/grafik-status";
import { Ikon, type NamaIkon } from "@/components/ikon";
import { KartuPertanyaan } from "@/components/kartu-pertanyaan";
import { PasangPwa } from "@/components/pasang-pwa";
import { TombolIsiContoh } from "@/components/tombol-contoh";
import { TombolMata } from "@/components/tombol-mata";
import { pemakaianStok, pertanyaanMenunggu, ringkasanMingguanTerakhir, semuaPekerjaan, statusAkun, transaksiRingkas, type RingkasanMingguan } from "@/lib/data";
import {
  hitungPeringatan, hitungRingkasanKeuntungan, namaPekerjaan, sisaTagihan, STATUS_AKTIF, type Peringatan, type RingkasanKeuntungan, type StatusPekerjaan,
} from "@/lib/domain/pekerjaan";
import { hariIni, rupiah, tambahHari, tanggalId } from "@/lib/domain/uang";
import { totalUtang } from "@/lib/domain/utang";
import { nomorWa, teksPengingatAmbil, urlWa } from "@/lib/domain/pesan-pelanggan";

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
  const [jobs, transaksi, pertanyaan, pakai, mingguan, akun] = await Promise.all([
    semuaPekerjaan(), transaksiRingkas(), pertanyaanMenunggu(), pemakaianStok(), ringkasanMingguanTerakhir(), statusAkun(),
  ]);
  const hari = hariIni(); // setelah IO, agar tidak ikut prerender
  const belumLunas = jobs.filter((j) => (STATUS_AKTIF as readonly string[]).includes(j.status));
  const hitung = (...s: StatusPekerjaan[]) => jobs.filter((j) => s.includes(j.status)).length;
  const jumlah = {
    dikerjakan: hitung("diterima", "dikerjakan", "menunggu_sparepart"),
    selesai: hitung("selesai"),
    dibayar: hitung("dibayar"),
  };
  const piutang = jobs
    .filter((j) => j.status === "selesai")
    .map((j) => ({ id: j.id, nama: namaPekerjaan(j), sisa: sisaTagihan(j, transaksi) }))
    .filter((p) => p.sisa > 0)
    .sort((a, b) => b.sisa - a.sisa);
  const keuntungan = hitungRingkasanKeuntungan(jobs, transaksi, pakai);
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

  return (
    <>
      {akun?.anonim && (
        <>
          <PopupAkun />
          <BannerAkun />
        </>
      )}
      <Hero
        tanggal={tanggalId(hari)}
        keuntungan={keuntungan}
      />
      {/* shortcut: kartu dirender dua kali (HP di bawah saldo, desktop di kolom kanan); satukan bila tata letak beranda jadi satu grid. */}
      <div className="lg:hidden">
        <KartuBelumDibayar piutang={piutang} />
      </div>
      <KartuRingkasanMingguan ringkasan={mingguan} />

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
            <div className="hidden lg:block">
              <KartuBelumDibayar piutang={piutang} />
            </div>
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
          <div className="space-y-5 lg:col-span-5">
            <div className="hidden lg:block">
              <KartuBelumDibayar piutang={piutang} />
            </div>
            <PasangPwa ringkas />
          </div>
        </div>
      )}
    </>
  );
}

/** Nominal kartu saldo; diganti "Rp •••••" saat tombol mata aktif (spec beranda-peringatan). */
function Nominal({ children }: { children: ReactNode }) {
  return (
    <>
      <span className="group-data-[sembunyi=true]:hidden">{children}</span>
      <span className="hidden group-data-[sembunyi=true]:inline">Rp •••••</span>
    </>
  );
}

/** Kartu saldo bergaya bank digital (spec beranda-peringatan: Kartu saldo keuntungan bersih). */
function Hero({ tanggal, keuntungan }: { tanggal: string; keuntungan: RingkasanKeuntungan }) {
  const rugi = keuntungan.labaKas < 0;
  const arus = [
    { label: "Uang Masuk", nilai: keuntungan.pemasukan, ikon: "masuk", warna: "bg-emerald-400/20 text-emerald-300" },
    { label: "Uang Keluar", nilai: keuntungan.pengeluaran, ikon: "keluar", warna: "bg-rose-400/20 text-rose-300" },
  ] as const;

  return (
    <section
      data-saldo
      data-sembunyi="false"
      aria-label="Saldo keuntungan"
      className="group pola-gelap hiasan-sirkuit -mx-4 -mt-4 rounded-b-[28px] px-5 pt-2 pb-5 md:mx-0 md:mt-0 md:rounded-3xl md:px-7 md:py-6 lg:flex lg:items-end lg:justify-between lg:gap-8"
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium tracking-wide text-white/70">Ringkasan · {tanggal}</p>
        <div className="mt-3 flex items-center gap-1">
          <p className="text-sm font-medium text-white/85">{rugi ? "Rugi Bersih" : "Keuntungan Bersih"}</p>
          <TombolMata />
        </div>
        <p className={`angka truncate text-[2.2rem] leading-tight font-bold md:text-[2.6rem] ${rugi ? "text-rose-300" : "text-white"}`}>
          <Nominal>
            <AngkaBergulir nilai={keuntungan.labaKas} format="rupiah" />
          </Nominal>
        </p>
        <p className="mt-0.5 text-xs text-white/70">
          Untung dari pekerjaan <span className="angka font-semibold text-kuning"><Nominal>{rupiah(keuntungan.untungPekerjaan)}</Nominal></span>
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5 lg:max-w-md">
          {arus.map((a) => (
            <Link key={a.label} href="/riwayat" className="flex min-w-0 items-center gap-2.5 rounded-2xl bg-white/10 px-3 py-2.5 ring-1 ring-white/15 hover:bg-white/15">
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${a.warna}`}>
                <Ikon nama={a.ikon} className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] text-white/70">{a.label}</span>
                <span className="angka block truncate text-sm font-bold"><Nominal>{rupiah(a.nilai)}</Nominal></span>
              </span>
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:mt-0 lg:w-80 lg:shrink-0">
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

/** Piutang pelanggan di luar kartu saldo (spec beranda-peringatan: Kartu belum dibayar pelanggan). */
function KartuBelumDibayar({ piutang }: { piutang: { id: string; nama: string; sisa: number }[] }) {
  if (!piutang.length) return null;
  const total = piutang.reduce((n, p) => n + p.sisa, 0);
  return (
    <section aria-labelledby="judul-piutang" className="kartu">
      <div className="flex items-baseline justify-between">
        <h2 id="judul-piutang" className="judul-bagian">
          Belum Dibayar Pelanggan
        </h2>
        <Link href="/pekerjaan" className="text-sm font-semibold text-brand">
          Lihat semua
        </Link>
      </div>
      <p className="angka mt-3 text-2xl font-bold text-slate-900">{rupiah(total)}</p>
      <p className="text-xs text-oranye-tua">{piutang.length} pekerjaan menunggu pembayaran</p>
      <ul className="mt-3 divide-y divide-slate-100">
        {piutang.slice(0, 3).map((p) => (
          <li key={p.id}>
            <Link href={`/pekerjaan/${p.id}`} className="flex items-center gap-3 py-2.5 text-sm hover:text-brand">
              <span className="h-2 w-2 shrink-0 rounded-full bg-oranye" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-slate-700">{p.nama}</span>
              <span className="angka font-semibold text-slate-900">{rupiah(p.sisa)}</span>
              <Ikon nama="kanan" className="h-4 w-4 shrink-0 text-slate-400" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Ringkasan minggu lalu dari cron mingguan (spec ringkasan-mingguan); tidak tampil bila belum ada. */
function KartuRingkasanMingguan({ ringkasan }: { ringkasan: RingkasanMingguan | null }) {
  if (!ringkasan) return null;
  const angka = [
    ["Pendapatan", ringkasan.pendapatan],
    ["Pengeluaran", ringkasan.pengeluaran],
    ["Untung", ringkasan.untung],
    ["Piutang", ringkasan.piutang],
  ] as const;
  return (
    <section aria-labelledby="judul-mingguan" className="kartu">
      <h2 id="judul-mingguan" className="judul-bagian">
        Ringkasan minggu lalu
      </h2>
      <p className="mt-1 text-xs text-slate-500">
        {tanggalId(ringkasan.minggu_mulai)} s.d. {tanggalId(tambahHari(ringkasan.minggu_mulai, 6))}
      </p>
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {angka.map(([label, nilai]) => (
          <div key={label} className="rounded-xl bg-latar/60 p-3">
            <dt className="text-xs text-slate-600">{label} </dt>
            <dd className={`angka text-base font-bold ${nilai < 0 ? "text-oranye-tua" : "text-slate-900"}`}>{rupiah(nilai)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function KerangkaBeranda() {
  return (
    <>
      <section className="pola-gelap hiasan-sirkuit -mx-4 -mt-4 space-y-3 rounded-b-[28px] px-5 pt-2 pb-5 md:mx-0 md:mt-0 md:rounded-3xl md:px-7 md:py-6" aria-busy>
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
