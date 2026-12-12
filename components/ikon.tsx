/** Set ikon garis 24px yang konsisten (pengganti emoji). Dekoratif: selalu aria-hidden. */
const PATH = {
  kamera: "M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  mikrofon: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  pensil: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4",
  gambar: "M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M14.5 9a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0",
  struk: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3",
  agen: "M7 7h10v10H7zM10 10h4v4h-4zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4",
  peringatan: "M12 4 2.5 20h19zM12 10v4M12 17v.01",
  dompet: "M3 7h15a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H3zM3 7l12-3v3M16 14h.01",
  tren: "M3 17l6-6 4 4 8-8M15 7h6v6",
  cek: "M5 12l5 5 9-10",
  kanan: "M9 6l6 6-6 6",
  kiri: "M15 6l-6 6 6 6",
  bawah: "M6 9l6 6 6-6",
  plus: "M12 5v14M5 12h14",
  rumah: "M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  kunci: "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z",
  daftar: "M4 6h16M4 12h16M4 18h10",
  cari: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  masuk: "M17 7 7 17M15 17H7V9",
  keluar: "M7 17 17 7M9 7h8v8",
  kalender: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  offline: "M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 5-2.7M19 12.5a10 10 0 0 0-3-2M12 20h.01",
  stop: "M7 7h10v10H7z",
  kirim: "M4 12 20 4l-6 16-3-7z",
} as const;

export type NamaIkon = keyof typeof PATH;

export function Ikon({ nama, className = "h-5 w-5", tebal = 2 }: { nama: NamaIkon; className?: string; tebal?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={tebal} strokeLinecap="round" strokeLinejoin="round">
      <path d={PATH[nama]} />
    </svg>
  );
}

/** Logo: chip kuning dengan kunci pas, dipakai di header. */
export function Logo() {
  return (
    <span className="grid h-9 w-9 place-items-center rounded-xl bg-kuning text-brand shadow-[0_4px_12px_-4px_rgb(243_198_35/0.8)]">
      <Ikon nama="kunci" className="h-5 w-5" tebal={2.2} />
    </span>
  );
}
