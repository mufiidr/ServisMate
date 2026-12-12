import { Suspense } from "react";
import { PanelCatat } from "@/components/panel-catat";
import { Judul, Memuat } from "@/components/umum";
import { semuaPekerjaan } from "@/lib/data";
import { namaPekerjaan } from "@/lib/domain/pekerjaan";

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
  const [{ tab }, jobs] = await Promise.all([searchParams, semuaPekerjaan(["dikerjakan", "selesai"])]);
  const awal = tab === "chat" || tab === "cepat" ? tab : "foto";
  return <PanelCatat tabAwal={awal} pekerjaan={jobs.map((j) => ({ id: j.id, nama: namaPekerjaan(j) }))} />;
}
