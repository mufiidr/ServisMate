import { Ikon } from "@/components/ikon";

/** Kartu kosong dengan ikon, dipakai saat daftar tidak berisi data. */
export function Kosong({ ikon, judul, children }: { ikon: Parameters<typeof Ikon>[0]["nama"]; judul: string; children?: React.ReactNode }) {
  return (
    <div className="kartu space-y-3 p-6 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand">
        <Ikon nama={ikon} className="h-6 w-6" />
      </span>
      <p className="font-display font-bold text-slate-900">{judul}</p>
      {children}
    </div>
  );
}
