"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { majukanStatus } from "@/app/actions";
import { Ikon } from "@/components/ikon";
import type { StatusPekerjaan } from "@/lib/domain/pekerjaan";

const TEKS: Partial<Record<StatusPekerjaan, string>> = {
  dikerjakan: "Tandai Selesai",
  selesai: "Tandai Dibayar",
};

export function TombolStatus({ jobId, status }: { jobId: string; status: StatusPekerjaan }) {
  const router = useRouter();
  const [proses, mulai] = useTransition();
  const [galat, setGalat] = useState<string | null>(null);
  const teks = TEKS[status];
  if (!teks) return null;
  return (
    <>
      <button
        type="button"
        className="tombol-aksen min-h-12 w-full"
        disabled={proses}
        onClick={() =>
          mulai(async () => {
            const r = await majukanStatus(jobId);
            setGalat(r && !r.ok ? r.pesan : null);
            router.refresh();
          })
        }
      >
        {proses ? "Menyimpan…" : <><Ikon nama="cek" /> {teks}</>}
      </button>
      {galat && (
        <p role="alert" className="text-sm text-red-700">
          {galat}
        </p>
      )}
    </>
  );
}
