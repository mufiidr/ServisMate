import { Suspense } from "react";
import { PanelAkun } from "@/components/panel-akun";
import { PanelAtur } from "@/components/panel-atur";
import { PasangPwa } from "@/components/pasang-pwa";
import { Judul, Memuat } from "@/components/umum";
import { kategoriKustom, semuaAturan, semuaStok, statusAkun } from "@/lib/data";

export const metadata = { title: "Atur" };

export default function AturPage() {
  return (
    <>
      <Judul sub="Kategori, aturan agen, stok spare part, dan instalasi HP">Atur</Judul>
      <Suspense fallback={null}>
        <KartuAkun />
      </Suspense>
      <PasangPwa />
      <Suspense fallback={<Memuat baris={4} />}>
        <IsiAtur />
      </Suspense>
    </>
  );
}

async function KartuAkun() {
  const status = await statusAkun();
  if (!status) return null;
  return <PanelAkun status={status} />;
}

async function IsiAtur() {
  const [aturan, kategori, stok] = await Promise.all([semuaAturan(), kategoriKustom(), semuaStok()]);
  return <PanelAtur aturan={aturan} kategori={kategori} stok={stok} />;
}
