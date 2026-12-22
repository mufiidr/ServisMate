import { Suspense } from "react";
import { LayarMasuk } from "@/components/layar-masuk";
import { Memuat } from "@/components/umum";
import { modeLokal } from "@/lib/supabase/konfig";

export const metadata = { title: "Masuk" };

/** Tujuan semua perangkat tanpa sesi, diarahkan proxy.ts (spec sesi-dan-navigasi). */
export default function MasukPage({ searchParams }: PageProps<"/masuk">) {
  return (
    <div data-layar-masuk className="mx-auto flex min-h-[80dvh] w-full max-w-sm flex-col justify-center">
      <Suspense fallback={<Memuat baris={3} />}>
        <Isi searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Isi({ searchParams }: Pick<PageProps<"/masuk">, "searchParams">) {
  const { email } = await searchParams;
  return <LayarMasuk lokal={modeLokal()} emailGagal={email === "gagal"} />;
}
