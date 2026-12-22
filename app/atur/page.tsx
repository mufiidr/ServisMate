import { Suspense } from "react";
import { PanelAtur } from "@/components/panel-atur";
import { PasangPwa } from "@/components/pasang-pwa";
import { Judul, Memuat } from "@/components/umum";
import { kategoriKustom, semuaAturan, semuaStok } from "@/lib/data";

export const metadata = { title: "Atur" };

export default function AturPage() {
  return (
    <>
      <Judul sub="Kategori, aturan agen, stok spare part, dan instalasi HP">Atur</Judul>
      <PasangPwa />
      <Suspense fallback={<Memuat baris={4} />}>
        <IsiAtur />
      </Suspense>
    </>
  );
}

async function IsiAtur() {
  const [aturan, kategori, stok] = await Promise.all([semuaAturan(), kategoriKustom(), semuaStok()]);
  return <PanelAtur aturan={aturan} kategori={kategori} stok={stok} />;
}
