import { Suspense } from "react";
import { PanelAtur } from "@/components/panel-atur";
import { PasangPwa } from "@/components/pasang-pwa";
import { Judul, Memuat } from "@/components/umum";
import { kategoriKustom, semuaAturan, semuaPekerjaan, semuaStok, transaksiRingkas } from "@/lib/data";

export const metadata = { title: "Pengaturan" };

export default function AturPage() {
  return (
    <>
      <Judul sub="Stok spare part, toko yang dikenali, dan kategori">Pengaturan</Judul>
      <PasangPwa />
      <Suspense fallback={<Memuat baris={4} />}>
        <IsiAtur />
      </Suspense>
    </>
  );
}

async function IsiAtur() {
  const [aturan, kategori, stok, jobs, transaksi] = await Promise.all([
    semuaAturan(), kategoriKustom(), semuaStok(), semuaPekerjaan(), transaksiRingkas(),
  ]);
  const adaData = [aturan, stok, jobs, transaksi].some((d) => d.length > 0);
  return <PanelAtur aturan={aturan} kategori={kategori} stok={stok} adaData={adaData} />;
}
