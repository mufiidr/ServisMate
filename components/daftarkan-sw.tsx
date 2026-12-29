"use client";

import { useEffect } from "react";
import "@/components/prompt-pasang"; // menangkap tawaran pasang di halaman mana pun

export function DaftarkanSW() {
  useEffect(() => {
    // Di dev, SW mengganggu hot reload; aktif hanya di build produksi.
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch((e) => console.warn("Service worker gagal didaftarkan", e));
    }
  }, []);
  return null;
}
