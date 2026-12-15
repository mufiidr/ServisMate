import { Suspense } from "react";
import { PanelCatat } from "@/components/panel-catat";
import { Judul, Memuat } from "@/components/umum";
import { kategoriKustom, semuaPekerjaan } from "@/lib/data";
import { namaPekerjaan, STATUS_AKTIF } from "@/lib/domain/pekerjaan";

export const metadata = { title: "Catat" };

export default function Catat({ searchParams }: PageProps<"/catat">) {
  return (
    <>
      <Judul sub="Foto, ucapkan, atau ketik pengeluaranmu">Catat</Judul>
      <Suspense fallback={<Memuat />}>
        <Isi searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Isi({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ tab }, jobs, kustom] = await Promise.all([
    searchParams,
    semuaPekerjaan([...STATUS_AKTIF]),
    kategoriKustom(),
  ]);
  const awal = tab === "chat" || tab === "cepat" ? tab : "foto";
  const kustomKeluar = kustom.filter((k) => k.tipe === "keluar").map((k) => k.name);
  const kustomMasuk = kustom.filter((k) => k.tipe === "masuk").map((k) => k.name);
  return (
    <PanelCatat
      tabAwal={awal}
      pekerjaan={jobs.map((j) => ({ id: j.id, nama: namaPekerjaan(j) }))}
      kustomKeluar={kustomKeluar}
      kustomMasuk={kustomMasuk}
    />
  );
}
