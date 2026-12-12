"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { isiDataContoh } from "@/app/actions";

export function TombolIsiContoh() {
  const router = useRouter();
  const [proses, mulai] = useTransition();
  const [pesan, setPesan] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        className="tombol-garis w-full"
        disabled={proses}
        onClick={() =>
          mulai(async () => {
            const r = await isiDataContoh();
            setPesan(r?.pesan ?? null);
            router.refresh();
          })
        }
      >
        {proses ? "Mengisi…" : "Isi Data Contoh"}
      </button>
      {pesan && (
        <p role="status" className="mt-2 text-center text-sm text-slate-600">
          {pesan}
        </p>
      )}
    </div>
  );
}
