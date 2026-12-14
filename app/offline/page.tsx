import { Ikon } from "@/components/ikon";

export const metadata = { title: "Offline" };

export default function Offline() {
  return (
    <section className="kartu space-y-3 p-6 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand">
        <Ikon nama="offline" className="h-7 w-7" />
      </span>
      <h1 className="font-display text-xl font-bold text-brand">Kamu sedang offline</h1>
      <p className="text-slate-600">Sambungkan internet lalu buka lagi. Data yang sudah tersimpan aman.</p>
    </section>
  );
}
