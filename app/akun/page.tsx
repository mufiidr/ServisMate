import { Suspense } from "react";
import { PanelAkun } from "@/components/panel-akun";
import { Judul, Memuat } from "@/components/umum";
import { statusAkun } from "@/lib/data";

export const metadata = { title: "Akun" };

export default function AkunPage() {
  return (
    <div className="mx-auto w-full max-w-sm space-y-5">
      <Judul sub="Simpan data kamu ke akun supaya aman dan bisa dibuka di HP lain">Akun</Judul>
      <Suspense fallback={<Memuat baris={3} />}>
        <IsiAkun />
      </Suspense>
    </div>
  );
}

async function IsiAkun() {
  const status = await statusAkun();
  if (!status) {
    return <p className="kartu text-sm text-slate-600">Akun belum tersedia di mode penyimpanan lokal.</p>;
  }
  return <PanelAkun status={status} />;
}
