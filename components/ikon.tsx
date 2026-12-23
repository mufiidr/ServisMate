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
  atur: "M4 6h4M12 6h8M4 12h10M18 12h2M4 18h6M14 18h6M10 4v4M16 10v4M12 16v4",
  unduh: "M12 3v12M7 10l5 5 5-5M5 20h14",
  whatsapp: "M20 11.5a8 8 0 0 1-11.7 7.1L4 20l1.4-4.2A8 8 0 1 1 20 11.5zM9.5 9.5c.4 1.8 2.2 3.6 4 4l1.3-1.1 1.7.8-.4 1.6c-.4.4-1.2.6-2 .4a9.2 9.2 0 0 1-5.6-5.6c-.2-.8 0-1.6.4-2l1.6-.4.8 1.7z",
  garansi: "M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6zM9.5 12l2 2 3.5-4",
  kotak: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10",
  salin: "M9 9h10v10H9zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1",
  hapus: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  hp: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2",
  dokumen: "M6 3h9l4 4v14H6zM15 3v4h4M9 12h6M9 16h6",
  chatbot: "M4 6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H9l-5 4V6zM9 9.5h.01M15 9.5h.01M9.5 13a3.5 3.5 0 0 0 5 0",
  tutup: "M6 6l12 12M18 6L6 18",
  mata: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  mataTutup: "M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2",
  akun: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  ulang: "M4 12a8 8 0 0 1 13.7-5.7L20 8M20 4v4h-4M20 12a8 8 0 0 1-13.7 5.7L4 16M4 20v-4h4",
} as const;

export type NamaIkon = keyof typeof PATH;

export function Ikon({ nama, className = "h-5 w-5", tebal = 2 }: { nama: NamaIkon; className?: string; tebal?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={tebal} strokeLinecap="round" strokeLinejoin="round">
      <path d={PATH[nama]} />
    </svg>
  );
}

/** Logo transparan; sumber vektornya docs/desain/logo.svg. 256 px cukup untuk layar 3x dan lebih halus daripada gambar besar yang dikecilkan browser. */
export function Logo({ ukuran = "h-9 w-9" }: { ukuran?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- logo kecil statis dari public/
  return <img src="/ikon/logo-servismate.png" alt="" aria-hidden className={`${ukuran} shrink-0`} />;
}
