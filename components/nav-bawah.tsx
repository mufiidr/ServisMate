"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ikon, Logo, type NamaIkon } from "@/components/ikon";

const MENU: { href: string; label: string; ikon: NamaIkon }[] = [
  { href: "/", label: "Beranda", ikon: "rumah" },
  { href: "/catat", label: "Catat", ikon: "plus" },
  { href: "/pekerjaan", label: "Pekerjaan", ikon: "kunci" },
  { href: "/riwayat", label: "Riwayat", ikon: "daftar" },
  { href: "/atur", label: "Pengaturan", ikon: "atur" },
];

/** Bagian dinamis: membaca URL, jadi dibungkus Suspense di layout (cacheComponents). */
export function NavBawahAktif() {
  return <NavBawah path={usePathname()} />;
}

/** Tanpa path = cangkang statis tanpa menu aktif, dipakai sebagai fallback. */
export function NavBawah({ path = "" }: { path?: string }) {
  return (
    <nav
      data-kerangka
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md border-t md:max-w-3xl border-brand/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden print:hidden"
    >
      <ul className="grid grid-cols-5">
        {MENU.map((m) => {
          const aktif = m.href === "/" ? path === "/" : path.startsWith(m.href);
          return (
            <li key={m.href}>
              <Link
                href={m.href}
                aria-current={aktif ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] whitespace-nowrap ${aktif ? "font-semibold text-brand" : "font-medium text-slate-500"}`}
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

/** Sidebar desktop dinamis: membaca URL, dibungkus Suspense di layout. */
export function NavSampingAktif({ akun }: { akun: ReactNode }) {
  return <NavSamping path={usePathname()} akun={akun} />;
}

/** Sidebar desktop statis (juga dipakai sebagai fallback Suspense). */
export function NavSamping({ path = "", akun }: { path?: string; akun: ReactNode }) {
  return (
    <aside
      data-kerangka
      aria-label="Navigasi desktop"
      className="bg-brand text-white hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:p-5 print:hidden"
    >
      <div className="space-y-7">
        <Link href="/" className="flex w-fit items-center gap-3 whitespace-nowrap">
          <Logo />
          <span className="font-display text-xl leading-none font-bold tracking-tight text-white">
            Servis<span className="text-kuning">Mate</span>
          </span>
        </Link>

        <nav aria-label="Menu utama desktop">
          <ul className="space-y-1.5">
            {MENU.map((m) => {
              const aktif = m.href === "/" ? path === "/" : path.startsWith(m.href);
              return (
                <li key={m.href}>
                  <Link
                    href={m.href}
                    aria-current={aktif ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm whitespace-nowrap transition ${
                      aktif
                        ? "bg-white/15 font-semibold text-kuning shadow-sm ring-1 ring-white/15"
                        : "font-medium text-white/80 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Ikon nama={m.ikon} className={`h-5 w-5 shrink-0 ${aktif ? "text-kuning" : "text-white/75"}`} />
                    <span>{m.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div className="space-y-2 border-t border-white/15 pt-4">
        <Link href="/catat?tab=foto" className="tombol-aksen w-full text-sm whitespace-nowrap">
          <Ikon nama="kamera" className="h-4 w-4 shrink-0" />
          Foto Struk Baru
        </Link>
        <Link
          href="/pekerjaan/baru"
          className="tombol w-full bg-white/10 text-sm text-white ring-1 ring-white/20 hover:bg-white/15 whitespace-nowrap"
        >
          <Ikon nama="plus" className="h-4 w-4 shrink-0" />
          Pekerjaan Baru
        </Link>
        <div className="mt-4 border-t border-white/15 pt-2">
          <Link
            href="/akun"
            aria-current={path.startsWith("/akun") ? "page" : undefined}
            className="flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium whitespace-nowrap text-white/80 hover:bg-white/10 hover:text-white aria-[current=page]:text-kuning"
          >
            {akun}
          </Link>
        </div>
      </div>
    </aside>
  );
}
