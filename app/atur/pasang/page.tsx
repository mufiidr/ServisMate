import Link from "next/link";
import { Ikon } from "@/components/ikon";
import { Judul } from "@/components/umum";

export const metadata = { title: "Panduan Pasang" };

const PANDUAN = [
  {
    perangkat: "HP atau tablet Android",
    langkah: ["Buka ServisMate di Chrome.", "Ketuk menu ⋮ di kanan atas.", "Pilih “Tambahkan ke layar utama” atau “Instal aplikasi”.", "Ketuk “Instal”."],
  },
  {
    perangkat: "iPhone atau iPad",
    langkah: ["Buka ServisMate di Safari.", "Ketuk ikon Bagikan (kotak dengan panah ke atas).", "Gulir ke bawah, lalu pilih “Tambah ke Layar Utama”.", "Ketuk “Tambah”."],
  },
  {
    perangkat: "Laptop atau komputer",
    langkah: ["Buka ServisMate di Chrome atau Edge.", "Klik ikon instal di ujung kanan kolom alamat.", "Klik “Instal”."],
  },
  {
    perangkat: "Mac dengan Safari",
    langkah: ["Buka ServisMate di Safari.", "Buka menu File di bagian atas layar.", "Pilih “Tambahkan ke Dock”, lalu klik “Tambah”."],
  },
];

export default function PanduanPasangPage() {
  return (
    <>
      <div>
        <Link href="/atur" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-slate-600 hover:text-brand">
          <Ikon nama="kiri" className="h-4 w-4" /> Pengaturan
        </Link>
        <Judul sub="Ikuti langkah sesuai perangkatmu">Panduan Pasang ServisMate</Judul>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {PANDUAN.map((p) => (
          <section key={p.perangkat} className="kartu space-y-3">
            <h2 className="font-display font-bold text-brand">{p.perangkat}</h2>
            <ol className="space-y-2 text-sm text-slate-700">
              {p.langkah.map((l, i) => (
                <li key={l} className="flex gap-2.5">
                  <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{l}</span>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
      <p className="text-sm text-slate-600">Nama menu bisa sedikit berbeda, tergantung versi dan bahasa browser.</p>
    </>
  );
}
