"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Ikon } from "@/components/ikon";

type PromptInstalasiEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function langgananStandalone(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function cekStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || Boolean(nav.standalone);
}

function cekIos(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function PasangPwa({ ringkas = false }: { ringkas?: boolean }) {
  const [promptEvent, setPromptEvent] = useState<PromptInstalasiEvent | null>(null);
  const [terpasangBaru, setTerpasangBaru] = useState(false);
  const [bukaPanduan, setBukaPanduan] = useState(false);

  const sudahStandalone = useSyncExternalStore(langgananStandalone, cekStandalone, () => false);
  const isIos = useSyncExternalStore(() => () => {}, cekIos, () => false);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as PromptInstalasiEvent);
    };
    const onInstalled = () => {
      setPromptEvent(null);
      setTerpasangBaru(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function pasangSekarang() {
    if (!promptEvent) {
      setBukaPanduan((v) => !v);
      return;
    }
    await promptEvent.prompt();
    const pilihan = await promptEvent.userChoice;
    if (pilihan.outcome === "accepted") {
      setPromptEvent(null);
      setTerpasangBaru(true);
    }
  }

  if (ringkas && (sudahStandalone || terpasangBaru)) return null;

  if (ringkas) {
    return (
      <div className="kartu flex items-center justify-between gap-3 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
            <Ikon nama="hp" className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-brand">Pasang ServisMate di HP</p>
            <p className="truncate text-xs text-slate-500">Tanpa Play Store, tampil layar penuh & tetap bisa dibuka offline</p>
          </div>
        </div>
        <button type="button" onClick={() => void pasangSekarang()} className="tombol-garis min-h-9 shrink-0 px-3 text-xs">
          {promptEvent ? "Pasang" : "Panduan"}
        </button>
      </div>
    );
  }

  return (
    <section className="kartu space-y-3" aria-label="Pasang aplikasi di HP">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="pola-gelap grid h-9 w-9 shrink-0 place-items-center rounded-xl text-kuning">
            <Ikon nama="hp" className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-brand">Pasang di HP (PWA)</h2>
            <p className="text-xs text-slate-500">
              {sudahStandalone || terpasangBaru
                ? "Aplikasi sudah berjalan dalam mode layar penuh."
                : "Pasang langsung dari browser tanpa lewat Play Store atau App Store."}
            </p>
          </div>
        </div>
        {!sudahStandalone && !terpasangBaru && (
          <button type="button" onClick={() => void pasangSekarang()} className="tombol-aksen min-h-9 shrink-0 px-3 text-xs">
            {promptEvent ? "Pasang di HP" : bukaPanduan ? "Tutup" : "Cara Pasang"}
          </button>
        )}
      </div>

      {(bukaPanduan || (!promptEvent && !sudahStandalone && !terpasangBaru)) && (
        <div className="space-y-2 rounded-xl bg-latar p-3 text-xs text-slate-700 ring-1 ring-brand/10">
          {isIos ? (
            <p>
              <strong>iPhone / iPad (Safari):</strong> Ketuk ikon <strong>Bagikan (Share)</strong> di bilah bawah Safari, lalu pilih{" "}
              <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.
            </p>
          ) : (
            <>
              <p>
                <strong>Android (Chrome):</strong> Ketuk menu <strong>⋮</strong> di kanan atas, lalu pilih{" "}
                <strong>Tambahkan ke layar utama</strong> atau <strong>Instal aplikasi</strong>.
              </p>
              <p className="text-slate-500">
                <strong>iOS (Safari):</strong> Ketuk ikon Bagikan (Share) lalu pilih <strong>Add to Home Screen</strong>.
              </p>
            </>
          )}
        </div>
      )}
    </section>
  );
}
