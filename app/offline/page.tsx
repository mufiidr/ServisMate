import { Ikon } from "@/components/ikon";

export const metadata = { title: "Offline" };

// Service worker menyajikan halaman ini di alamat yang semula dibuka, jadi cukup dimuat ulang.
const MUAT_ULANG = `addEventListener("online",()=>location.pathname==="/offline"?location.replace("/"):location.reload())`;

export default function Offline() {
  return (
    <section className="kartu space-y-3 p-6 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand">
        <Ikon nama="offline" className="h-7 w-7" />
      </span>
      <h1 className="font-display text-xl font-bold text-brand">Kamu sedang offline</h1>
      <p className="text-slate-600">
        Catatanmu yang sudah tersimpan tetap aman. Begitu internet kembali, data kamu dimuat ulang otomatis dan kamu bisa mencatat lagi.
      </p>
      {/* Skrip langsung di HTML: berkas JS halaman ini belum tentu ada di cache saat offline. */}
      <script dangerouslySetInnerHTML={{ __html: MUAT_ULANG }} />
    </section>
  );
}
