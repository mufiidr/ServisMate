import { Suspense } from "react";
import { PanelAkun } from "@/components/panel-akun";
import { PanelAtur } from "@/components/panel-atur";
import { PasangPwa } from "@/components/pasang-pwa";
import { Judul, Memuat } from "@/components/umum";
import { kategoriKustom, semuaAturan, semuaStok, statusAkun } from "@/lib/data";

export const metadata = { title: "Atur" };

export default function AturPage({ searchParams }: PageProps<"/atur">) {
  return (
    <>
      <Judul sub="Kategori, aturan agen, stok spare part, dan instalasi HP">Atur</Judul>
      <Suspense fallback={null}>
        <KartuAkun searchParams={searchParams} />
      </Suspense>
      <PasangPwa />
      <Suspense fallback={<Memuat baris={4} />}>
        <IsiAtur />
      </Suspense>
    </>
  );
}

async function KartuAkun({ searchParams }: Pick<PageProps<"/atur">, "searchParams">) {
  const [status, { akun }] = await Promise.all([statusAkun(), searchParams]);
  if (!status) return null;
  return <PanelAkun status={status} kode={typeof akun === "string" ? akun : undefined} />;
}

async function IsiAtur() {
  const [aturan, kategori, stok] = await Promise.all([semuaAturan(), kategoriKustom(), semuaStok()]);
  return <PanelAtur aturan={aturan} kategori={kategori} stok={stok} />;
}
