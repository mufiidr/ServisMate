"use client";

import { useSyncExternalStore } from "react";

type PromptInstalasiEvent = Event & { prompt: () => Promise<{ outcome: "accepted" | "dismissed" }> };

let tawaran: PromptInstalasiEvent | null = null;
let terpasang = false;
const pendengar = new Set<() => void>();
const kabari = () => pendengar.forEach((p) => p());
const langganan = (p: () => void) => {
  pendengar.add(p);
  return () => void pendengar.delete(p);
};

// Browser hanya menawarkan sekali per pemuatan, di halaman mana pun; karena itu disimpan di luar komponen dan dimuat dari layout.
if (typeof window !== "undefined") {
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    tawaran = e as PromptInstalasiEvent;
    kabari();
  });
  addEventListener("appinstalled", () => {
    tawaran = null;
    terpasang = true;
    kabari();
  });
  matchMedia("(display-mode: standalone)").addEventListener("change", kabari);
}

const cekTerpasang = () =>
  terpasang || matchMedia("(display-mode: standalone)").matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

export const useTerpasang = () => useSyncExternalStore(langganan, cekTerpasang, () => false);
export const useBisaPasang = () => useSyncExternalStore(langganan, () => tawaran !== null, () => false);

export async function pasangAplikasi() {
  const t = tawaran;
  // Satu tawaran hanya bisa dipakai sekali, juga bila pengguna menutupnya.
  tawaran = null;
  kabari();
  await t?.prompt();
}
