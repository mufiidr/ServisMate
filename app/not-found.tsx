import Link from "next/link";
import { Kosong } from "@/components/kosong";

export default function TidakDitemukan() {
  return (
    <Kosong ikon="cari" judul="Halaman tidak ditemukan">
      <p className="text-sm text-slate-600">Alamatnya salah, atau catatan ini sudah dihapus.</p>
      <Link href="/" className="tombol-utama w-full sm:w-auto">
        Ke Beranda
      </Link>
    </Kosong>
  );
}
