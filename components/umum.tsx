import Link from "next/link";
import { AksiTransaksi } from "@/components/aksi-transaksi";
import { Ikon } from "@/components/ikon";
import { Kosong } from "@/components/kosong";
import { LABEL_STATUS, type StatusPekerjaan } from "@/lib/domain/pekerjaan";
import { labelKategori, LABEL_METODE, rupiah, tanggalId } from "@/lib/domain/uang";
import type { Langkah, Transaksi } from "@/lib/data";

export function Memuat({ baris = 3 }: { baris?: number }) {
  return (
    <div className="space-y-3" aria-busy>
      {Array.from({ length: baris }, (_, i) => (
        <div key={i} className="kerangka h-20" />
      ))}
      <span className="sr-only" role="status">
        Memuat…
      </span>
    </div>
  );
}

export function Judul({ children, sub, aksi }: { children: React.ReactNode; sub?: string; aksi?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-brand">{children}</h1>
        {sub && <p className="mt-0.5 text-sm text-slate-600">{sub}</p>}
      </div>
      {aksi}
    </div>
  );
}

/** Kotak cari berbasis URL (?q=), dipakai Pekerjaan dan Riwayat. */
export function FormCari({ label, cari, filter }: { label: string; cari: string; filter: string }) {
  return (
    <form role="search" className="flex flex-1 gap-2 lg:max-w-md">
      <input type="hidden" name="filter" value={filter} />
      <label className="sr-only" htmlFor="cari">
        {label}
      </label>
      <div className="relative flex-1">
        <Ikon nama="cari" className="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-slate-400" />
        {/* key: isian ikut berubah saat pencarian dihapus lewat tautan. */}
        <input key={cari} id="cari" name="q" defaultValue={cari} placeholder={`${label}…`} className="input pl-10" />
      </div>
      <button className="tombol-utama">Cari</button>
    </form>
  );
}

export function TanpaHasil({ cari, hapus, semua }: { cari: string; hapus: string; semua?: { href: string; label: string } }) {
  return (
    <Kosong ikon="cari" judul={`Tidak ada yang cocok dengan “${cari}”`}>
      <div className="flex flex-col justify-center gap-2 sm:flex-row">
        {semua && (
          <Link href={semua.href} className="tombol-utama">
            {semua.label}
          </Link>
        )}
        <Link href={hapus} className="tombol-garis">
          Hapus pencarian
        </Link>
      </div>
    </Kosong>
  );
}

/** Chip filter berbasis URL, dipakai Pekerjaan dan Riwayat. */
export function NavFilter({ pilihan, aktif, path, query }: { pilihan: readonly { kunci: string; label: string }[]; aktif: string; path: string; query?: Record<string, string> }) {
  return (
    <nav aria-label="Filter" className="flex gap-1.5 overflow-x-auto p-0.5 [scrollbar-width:none]">
      {pilihan.map((f) => (
        <Link
          key={f.kunci}
          href={{ pathname: path, query: { filter: f.kunci, ...query } }}
          aria-current={aktif === f.kunci ? "true" : undefined}
          className={`flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-medium whitespace-nowrap ${aktif === f.kunci ? "bg-brand text-white shadow-sm" : "bg-white text-slate-700 ring-1 ring-brand/15 hover:bg-brand-50"}`}
        >
          {f.label}
        </Link>
      ))}
    </nav>
  );
}

const WARNA_STATUS: Record<StatusPekerjaan, { latar: string; titik: string }> = {
  diterima: { latar: "bg-white text-slate-700 ring-slate-300", titik: "bg-slate-400" },
  dikerjakan: { latar: "bg-kuning-50 text-brand ring-kuning/60", titik: "bg-kuning" },
  menunggu_sparepart: { latar: "bg-white text-oranye-tua ring-oranye/50", titik: "bg-oranye" },
  selesai: { latar: "bg-oranye-50 text-oranye-tua ring-oranye/40", titik: "bg-oranye" },
  dibayar: { latar: "bg-brand-50 text-brand ring-brand/20", titik: "bg-brand" },
  batal: { latar: "bg-slate-100 text-slate-600 ring-slate-200", titik: "bg-slate-400" },
};

export function LencanaStatus({ status }: { status: StatusPekerjaan }) {
  const w = WARNA_STATUS[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${w.latar}`}>
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${w.titik}`} />
      {LABEL_STATUS[status]}
    </span>
  );
}

export function JejakAgen({ langkah }: { langkah: Langkah[] }) {
  if (!langkah.length) return null;
  return (
    <div className="mt-4 rounded-xl bg-latar p-3 ring-1 ring-brand/10">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-brand uppercase">
        <Ikon nama="agen" className="h-4 w-4" /> Langkah Asisten
      </p>
      <ol className="relative space-y-2 text-sm before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-brand/15">
        {langkah.map((l) => (
          <li key={l.urutan} className="relative flex gap-2.5">
            <span
              aria-hidden
              className={`relative z-[1] mt-0.5 grid h-[15px] w-[15px] shrink-0 place-items-center rounded-full ${l.selesai ? "bg-brand text-white" : "bg-oranye text-brand ring-4 ring-oranye/20"}`}
            >
              {l.selesai && <Ikon nama="cek" className="h-2.5 w-2.5" tebal={3.5} />}
            </span>
            <span className={l.selesai ? "text-slate-700" : "font-semibold text-oranye-tua"}>
              <span className="sr-only">{l.selesai ? "Selesai:" : "Menunggu:"}</span>
              {l.aksi}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const SUMBER: Record<Transaksi["input_method"], string> = { manual: "Isi Manual", foto: "Foto struk", chat: "Ketik/Suara", sistem: "Otomatis" };

export function BarisTransaksi({
  t,
  pekerjaan = [],
  kategoriTambahan,
}: {
  t: Transaksi;
  pekerjaan?: { id: string; nama: string }[];
  kategoriTambahan?: { keluar: string[]; masuk: string[] };
}) {
  const masuk = t.tipe === "masuk";
  return (
    <div className="kartu p-0">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-start gap-3 p-4 [&::-webkit-details-marker]:hidden">
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${masuk ? "bg-brand text-kuning" : "bg-brand-50 text-brand"}`}>
            <Ikon nama={masuk ? "masuk" : t.input_method === "foto" ? "struk" : "keluar"} className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="leading-snug font-semibold break-words text-slate-900">{t.toko || t.transaction_items[0]?.nama_item || labelKategori(t.kategori)}</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {tanggalId(t.tanggal)} · {labelKategori(t.kategori)} · {SUMBER[t.input_method]} · {LABEL_METODE[t.metode ?? "tunai"]}
            </p>
            {t.jobs && (
              <p className="mt-1 flex items-center gap-1 text-xs font-medium text-brand">
                <Ikon nama="kunci" className="h-3.5 w-3.5" /> Servis {t.jobs.perangkat} {t.jobs.pelanggan}
              </p>
            )}
            {(t.status === "perlu_dicek" || t.menunggu_konfirmasi || t.tempo) && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {t.tempo && (
                  <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${t.tempo_lunas ? "bg-slate-100 text-slate-600" : "bg-oranye-50 text-oranye-tua ring-1 ring-oranye/40"}`}>
                    {t.tempo_lunas ? `Utang · lunas ${tanggalId(t.tempo_lunas)}` : "Utang"}
                  </span>
                )}
                {t.status === "perlu_dicek" && <span className="rounded-md bg-kuning px-2 py-0.5 text-[11px] font-bold text-brand">Perlu Dicek</span>}
                {t.menunggu_konfirmasi && <span className="rounded-md bg-oranye px-2 py-0.5 text-[11px] font-bold text-brand">Menunggu jawaban</span>}
              </div>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <p className={`angka font-bold ${masuk ? "text-brand" : "text-slate-900"}`}>
              {masuk ? "+" : "−"}
              {rupiah(t.total)}
            </p>
            <Ikon nama="bawah" className="h-4 w-4 text-slate-400 transition group-open:rotate-180" />
          </div>
        </summary>
        <div className="border-t border-slate-100 px-4 pt-1 pb-4">
          {t.transaction_items.length > 0 ? (
            <ul className="divide-y divide-dashed divide-slate-200 text-sm">
              {t.transaction_items.map((i) => (
                <li key={i.id} className={`flex justify-between gap-2 py-2 ${i.is_uncertain ? "-mx-2 rounded-lg bg-kuning-50 px-2" : ""}`}>
                  <span>
                    {i.qty > 1 && <span className="text-slate-500">{i.qty}× </span>}
                    {i.nama_item}
                    {i.is_uncertain && (
                      <span className="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-oranye-tua">
                        <Ikon nama="peringatan" className="h-3.5 w-3.5" /> Cek lagi
                      </span>
                    )}
                  </span>
                  <span className="angka text-slate-700">{rupiah(i.subtotal)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="pt-2 text-sm text-slate-500">Tidak ada rincian barang.</p>
          )}
          <JejakAgen langkah={t.agent_steps} />
          <div className="mt-3 border-t border-slate-100 pt-3">
            <AksiTransaksi
              tx={{
                id: t.id,
                tipe: t.tipe,
                total: t.total,
                kategori: t.kategori,
                toko: t.toko,
                tanggal: t.tanggal,
                job_id: t.job_id,
                status: t.status,
                catatan: t.catatan,
                metode: t.metode,
                tempo: t.tempo,
                tempo_lunas: t.tempo_lunas,
              }}
              pekerjaan={pekerjaan}
              kategoriTambahan={kategoriTambahan}
            />
          </div>
        </div>
      </details>
    </div>
  );
}
