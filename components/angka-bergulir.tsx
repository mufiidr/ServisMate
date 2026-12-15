"use client";

import type { CSSProperties } from "react";
import { rupiah } from "@/lib/domain/uang";

const DIGIT = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

type Props = {
  nilai: number;
  format?: "rupiah" | "angka";
  className?: string;
};

export function AngkaBergulir({ nilai, format = "rupiah", className = "" }: Props) {
  const teks = format === "rupiah" ? rupiah(nilai) : String(Math.round(nilai));
  const karakter = Array.from(teks);

  return (
    <span className={`inline-flex items-baseline whitespace-nowrap ${className}`}>
      <span className="sr-only">{teks}</span>
      <span aria-hidden="true" className="inline-flex items-center">
        {karakter.map((ch, idx) => {
          const dariKanan = karakter.length - 1 - idx;
          if (!/^\d$/.test(ch)) {
            return (
              <span key={`sym-${dariKanan}-${ch}`} className="inline-flex h-[1.2em] items-center leading-[1.2em]">
                {ch}
              </span>
            );
          }

          const digit = Number(ch);
          const startDigit = digit === 0 ? 6 : 0;
          const style = {
            transform: `translateY(-${digit * 10}%)`,
            "--start-y": `-${startDigit * 10}%`,
            animationDelay: `${idx * 45}ms`,
          } as CSSProperties;

          return (
            <span key={`dig-${dariKanan}`} className="relative inline-block h-[1.2em] overflow-hidden leading-[1.2em]">
              <span className="angka-gulir flex flex-col" style={style}>
                {DIGIT.map((d) => (
                  <span key={d} className="inline-flex h-[1.2em] items-center justify-center leading-[1.2em]">
                    {d}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
