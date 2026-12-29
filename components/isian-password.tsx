"use client";

import { useId, useState } from "react";
import { Ikon } from "@/components/ikon";

export const KELAS_ISIAN = "mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800";

/** Isian password dengan tombol mata. Tombolnya di luar label supaya tidak ikut menjadi nama isian. */
export function IsianPassword({ label, bantuan, ...rest }: {
  label: string;
  name: string;
  autoComplete: "current-password" | "new-password";
  required?: boolean;
  bantuan?: string;
}) {
  const [tampil, setTampil] = useState(false);
  const id = useId();
  return (
    <div>
      <div className="relative">
        <label className="block text-xs font-semibold text-slate-700">
          {label}
          <input
            {...rest}
            type={tampil ? "text" : "password"}
            maxLength={72}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby={bantuan && id}
            className={`${KELAS_ISIAN} pr-12`}
          />
        </label>
        <button
          type="button"
          onClick={() => setTampil(!tampil)}
          aria-label={`${tampil ? "Sembunyikan" : "Tampilkan"} ${label.toLowerCase()}`}
          className="absolute right-0 bottom-0 grid h-11 w-11 place-items-center rounded-xl text-slate-500 hover:text-brand"
        >
          <Ikon nama={tampil ? "mataTutup" : "mata"} />
        </button>
      </div>
      {bantuan && <p id={id} className="mt-1 text-xs text-slate-500">{bantuan}</p>}
    </div>
  );
}
