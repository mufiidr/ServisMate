"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ikon, type NamaIkon } from "@/components/ikon";

const MENU: { href: string; label: string; ikon: NamaIkon }[] = [
  { href: "/", label: "Beranda", ikon: "rumah" },
  { href: "/catat", label: "Catat", ikon: "plus" },
  { href: "/pekerjaan", label: "Pekerjaan", ikon: "kunci" },
  { href: "/riwayat", label: "Riwayat", ikon: "daftar" },
];

/** Bagian dinamis: membaca URL, jadi dibungkus Suspense di layout (cacheComponents). */
export function NavBawahAktif() {
  return <NavBawah path={usePathname()} />;
}

/** Tanpa path = cangkang statis tanpa menu aktif, dipakai sebagai fallback. */
export function NavBawah({ path = "" }: { path?: string }) {
  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md border-t border-brand/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="grid grid-cols-4">
        {MENU.map((m) => {
          const aktif = m.href === "/" ? path === "/" : path.startsWith(m.href);
          return (
            <li key={m.href}>
              <Link
                href={m.href}
                aria-current={aktif ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] ${aktif ? "font-semibold text-brand" : "font-medium text-slate-500"}`}
              >
                <span className={`grid h-8 w-14 place-items-center rounded-full transition ${aktif ? "bg-brand text-kuning" : ""}`}>
                  <Ikon nama={m.ikon} className="h-5 w-5" />
                </span>
                {m.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
