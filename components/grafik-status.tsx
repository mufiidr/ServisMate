import Link from "next/link";

type Jumlah = { dikerjakan: number; selesai: number; dibayar: number };

/*
 * Batang bertumpuk tunggal: bagian-dari-keseluruhan untuk 3 tahap pekerjaan
 * (Diterima, Dikerjakan, dan Menunggu Sparepart digabung jadi "Sedang dikerjakan"; Batal tidak dihitung).
 * Palet divalidasi (dataviz validate_palette): CVD lolos; kuning & oranye < 3:1 terhadap putih,
 * jadi legenda berlabel + angka selalu tampil (bukan warna saja) dan ada celah 2px antar-segmen.
 */
const TAHAP = [
  { kunci: "dikerjakan", label: "Sedang dikerjakan", warna: "bg-kuning" },
  { kunci: "selesai", label: "Siap diambil", warna: "bg-oranye" },
  { kunci: "dibayar", label: "Lunas", warna: "bg-brand" },
] as const;

export function GrafikStatus({ jumlah }: { jumlah: Jumlah }) {
  const total = jumlah.dikerjakan + jumlah.selesai + jumlah.dibayar;
  if (!total) return null;
  const persen = (n: number) => Math.round((n / total) * 100);

  return (
    <section aria-labelledby="judul-progres" className="kartu">
      <div className="flex items-center justify-between">
        <h2 id="judul-progres" className="judul-bagian">
          Status Pekerjaan
        </h2>
        <Link href="/pekerjaan?filter=semua" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand">
          {total} total
        </Link>
      </div>

      <div className="mt-4 flex h-3.5 gap-[2px]" aria-hidden>
        {TAHAP.filter((t) => jumlah[t.kunci] > 0).map((t) => (
          <div
            key={t.kunci}
            title={`${t.label}: ${jumlah[t.kunci]} pekerjaan (${persen(jumlah[t.kunci])}%)`}
            className={`${t.warna} min-w-2 rounded-[4px] transition-[flex-grow] duration-500 hover:brightness-110`}
            style={{ flexGrow: jumlah[t.kunci] }}
          />
        ))}
      </div>

      <ul className="mt-4 divide-y divide-slate-100">
        {TAHAP.map((t) => (
          <li key={t.kunci} className="flex items-center gap-2.5 py-2 text-sm">
            <span aria-hidden className={`h-3 w-3 shrink-0 rounded-[4px] ${t.warna}`} />
            <span className="flex-1 text-slate-700">{t.label}</span>
            <span className="angka text-base font-bold text-slate-900">{jumlah[t.kunci]}</span>
            <span className="w-10 text-right text-xs text-slate-500">{persen(jumlah[t.kunci])}%</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
