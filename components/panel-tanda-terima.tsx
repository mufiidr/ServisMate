import { Ikon } from "@/components/ikon";
import { nomorWa, teksTandaTerima, urlWa, type DataTandaTerima } from "@/lib/domain/pesan-pelanggan";

type Props = DataTandaTerima & { noHp: string | null; fotoUrl: string | null };

export function PanelTandaTerima({ noHp, fotoUrl, ...data }: Props) {
  const rincian = [
    ["Merek & Tipe", data.merekTipe],
    ["Nomor Seri/IMEI", data.nomorSeri],
    ["Kelengkapan Barang", data.kelengkapan],
    ["Kondisi Fisik Awal", data.kondisiAwal],
  ].filter((r): r is [string, string] => Boolean(r[1]));
  const bisaKirim = nomorWa(noHp) !== "";

  return (
    <section aria-labelledby="judul-tanda-terima" className="kartu space-y-3">
      <div className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
          <Ikon nama="struk" className="h-5 w-5" />
        </span>
        <div>
          <h2 id="judul-tanda-terima" className="font-display text-sm font-bold text-brand">
            Tanda Terima
          </h2>
          <p className="text-xs text-slate-500">Kondisi perangkat saat diterima</p>
        </div>
      </div>

      {rincian.length || fotoUrl ? (
        <>
          {rincian.length > 0 && (
            <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
              {rincian.map(([label, isi]) => (
                <div key={label}>
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="font-medium text-slate-800">{isi}</dd>
                </div>
              ))}
            </dl>
          )}
          {fotoUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- signed URL privat, tidak lewat optimasi gambar
            <img src={fotoUrl} alt={`Foto ${data.perangkat} saat diterima`} className="max-h-64 w-full rounded-xl object-cover ring-1 ring-brand/10" />
          )}
        </>
      ) : (
        <p className="text-sm text-slate-600">Belum ada data penerimaan.</p>
      )}

      {bisaKirim ? (
        <a
          href={urlWa(noHp, teksTandaTerima(data))}
          target="_blank"
          rel="noopener noreferrer"
          className="tombol min-h-11 w-full bg-emerald-600 text-sm text-white shadow-sm hover:bg-emerald-700"
        >
          <Ikon nama="whatsapp" className="h-4 w-4" /> Kirim Tanda Terima
        </a>
      ) : (
        <>
          <button type="button" disabled aria-describedby="tanpa-hp" className="tombol min-h-11 w-full bg-slate-200 text-sm text-slate-500">
            <Ikon nama="whatsapp" className="h-4 w-4" /> Kirim Tanda Terima
          </button>
          <p id="tanpa-hp" className="text-xs text-slate-600">
            Isi no. HP pelanggan untuk mengirim tanda terima.
          </p>
        </>
      )}
    </section>
  );
}
