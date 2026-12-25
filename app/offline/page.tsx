import { CatatOffline } from "@/components/catatan-tertunda";
import { Ikon } from "@/components/ikon";

export const metadata = { title: "Offline" };

/** Disajikan service worker di alamat yang semula dibuka; CatatOffline memuat ulang saat internet kembali. */
export default function Offline() {
  return (
    <div data-halaman-offline data-daftar-catatan className="mx-auto max-w-xl space-y-4">
      <section className="kartu space-y-3 p-6 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand">
          <Ikon nama="offline" className="h-7 w-7" />
        </span>
        <h1 className="font-display text-xl font-bold text-brand">Kamu sedang offline</h1>
        <p className="text-slate-600">
          Catatanmu yang sudah tersimpan tetap aman. Halaman ini dimuat ulang otomatis saat online.
        </p>
      </section>
      <CatatOffline />
    </div>
  );
}
