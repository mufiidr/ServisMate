"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Ikon } from "@/components/ikon";
import { adaHalamanOffline } from "@/components/halaman-offline";
import { adalahTeks, akunTerakhir, aturAkunTerakhir, daftarCatatan, dengarkanAntrean, hapusCatatan, kirimLagi, prosesAntrean, sedangDikirim, type Catatan } from "@/lib/antrean";
import { bacaPilihan, hapusPilihan, PILIHAN_KOSONG, ringkasCatatan, simpanPilihan, type PilihanHp } from "@/lib/pilihan";

const JEDA_COBA_LAGI_MS = 60_000;

/** Data tertunda dan pilihan form milik akun yang sedang dipakai; `akun` null sebelum terbaca atau bila sudah keluar. */
export function useCatatanTertunda() {
  const [isi, setIsi] = useState<{ akun: string | null; daftar: Catatan[]; dikirim: string | null; pilihan: PilihanHp }>({
    akun: null, daftar: [], dikirim: null, pilihan: PILIHAN_KOSONG,
  });
  useEffect(() => {
    let aktif = true;
    const muat = () =>
      void daftarCatatan()
        .catch(() => [])
        .then((daftar) => {
          const akun = akunTerakhir();
          if (aktif) setIsi({ akun, daftar, dikirim: sedangDikirim(), pilihan: akun ? bacaPilihan(akun, daftar) : PILIHAN_KOSONG });
        });
    muat();
    const berhenti = dengarkanAntrean(muat);
    return () => {
      aktif = false;
      berhenti();
    };
  }, []);
  return isi;
}

/** Dipasang di layout: mengirim antrean saat online, lalu memberi tahu hasil dan sisanya. */
export function PengirimCatatan({ pemilik, pilihan }: { pemilik: string | null; pilihan: PilihanHp | null }) {
  const router = useRouter();
  const jalur = usePathname();
  const diMasuk = jalur === "/masuk";
  const { akun, daftar } = useCatatanTertunda();
  const [terkirim, setTerkirim] = useState({ jumlah: 0, jalur: "" });
  const adaMenunggu = daftar.some((c) => !c.gagal);

  useEffect(() => {
    // Tidak dijalankan di setiap pindah halaman: tab lama bisa menimpa akun yang baru masuk di tab lain.
    if (diMasuk) {
      hapusPilihan();
      aturAkunTerakhir(null);
    } else if (pemilik) {
      // Hanya untuk mengisi form saat offline: gagal disalin tidak boleh merusak halaman.
      try {
        if (pilihan) simpanPilihan(pemilik, pilihan);
      } catch {}
      aturAkunTerakhir(pemilik);
    }
  }, [pemilik, pilihan, diMasuk]);

  useEffect(() => {
    if (!akun || !adaMenunggu) return;
    const kirim = () => {
      // Halaman offline memuat ulang dulu; pengiriman yang dimulai di sana akan terpotong.
      if (!navigator.onLine || document.hidden || adaHalamanOffline()) return;
      void prosesAntrean().catch(() => 0);
    };
    kirim();
    const jeda = setInterval(kirim, JEDA_COBA_LAGI_MS);
    addEventListener("online", kirim);
    document.addEventListener("visibilitychange", kirim);
    return () => {
      clearInterval(jeda);
      removeEventListener("online", kirim);
      document.removeEventListener("visibilitychange", kirim);
    };
    // `jalur`: langsung kirim saat halaman offline ditinggalkan lewat menu.
  }, [akun, adaMenunggu, jalur]);

  useEffect(
    () =>
      dengarkanAntrean((jumlah) => {
        if (!jumlah) return;
        setTerkirim({ jumlah, jalur: location.pathname });
        router.refresh();
      }),
    [router],
  );

  return (
    <>
      <div role="status" className="empty:hidden">
        {terkirim.jumlah > 0 && terkirim.jalur === jalur && (
          <p className="kartu mb-8 flex items-center gap-3 text-sm font-medium text-slate-800">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand text-kuning">
              <Ikon nama="cek" className="h-5 w-5" tebal={2.6} />
            </span>
            {terkirim.jumlah} catatan offline sudah terkirim.
          </p>
        )}
      </div>
      {daftar.length > 0 && (
        <Link
          href="/catat?tab=chat"
          data-ringkas-catatan
          className="mb-8 flex min-h-11 items-center gap-2 rounded-xl bg-kuning-50 px-4 text-sm font-semibold text-brand ring-1 ring-kuning/60 print:hidden"
        >
          <Ikon nama="offline" className="h-5 w-5 shrink-0" />
          <span className="flex-1">{daftar.length} catatan belum terkirim</span>
          <Ikon nama="kanan" className="h-4 w-4 shrink-0" />
        </Link>
      )}
    </>
  );
}

const jam = (iso: string) =>
  new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

/** Foto dari antrean, supaya struk yang ditolak bisa dikenali. */
function FotoTertunda({ foto }: { foto: Blob }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(foto);
    setSrc(url); // eslint-disable-line react-hooks/set-state-in-effect -- URL blob harus dibuat dan dilepas bersama komponennya
    return () => URL.revokeObjectURL(url);
  }, [foto]);
  // eslint-disable-next-line @next/next/no-img-element -- blob lokal, bukan aset yang dioptimasi
  return src ? <img src={src} alt="Foto yang belum terkirim" className="h-20 w-20 rounded-xl object-cover ring-1 ring-brand/15" /> : null;
}

/** Daftar data yang belum sampai ke server. Tanpa `onPerbaiki` (halaman offline) hanya bisa dihapus. */
export function DaftarCatatan({ onPerbaiki, kotakTerisi = false }: { onPerbaiki?: (c: Catatan) => void; kotakTerisi?: boolean }) {
  const { daftar, dikirim, pilihan } = useCatatanTertunda();
  const [konfirmasi, setKonfirmasi] = useState<string | null>(null);
  const [proses, setProses] = useState(false);
  const [pesan, setPesan] = useState("");
  if (!daftar.length) return null;

  async function kirimSekarang(ulang?: Catatan) {
    if (ulang) await kirimLagi(ulang);
    if (ulang && !onPerbaiki) return; // Halaman offline: dikirim setelah halaman dimuat ulang.
    setProses(true);
    setPesan("");
    const jumlah = await prosesAntrean().catch(() => 0);
    setProses(false);
    if (jumlah === 0 && (await daftarCatatan()).some((c) => !c.gagal)) setPesan("Belum berhasil terkirim. Catatan tetap aman di HP ini dan dicoba lagi otomatis.");
  }

  return (
    <section aria-label="Catatan belum terkirim" className="kartu space-y-3 text-left">
      <h2 className="font-display text-sm font-bold text-brand">Catatan belum terkirim ({daftar.length})</h2>
      <ul className="divide-y divide-slate-100">
        {daftar.map((c) => (
          <li key={c.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
            <p className="text-sm break-words whitespace-pre-wrap text-slate-900">{ringkasCatatan(c, pilihan)}</p>
            {c.foto && <FotoTertunda foto={c.foto} />}
            <p className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className={`rounded-md px-2 py-0.5 font-bold ${c.gagal ? "bg-oranye-50 text-oranye-tua ring-1 ring-oranye/40" : "bg-kuning-50 text-brand ring-1 ring-kuning/60"}`}>
                {dikirim === c.id ? "Sedang dikirim…" : c.gagal ? (adalahTeks(c) ? "Belum dipahami asisten" : "Perlu dicek") : "Menunggu internet"}
              </span>
              {jam(c.dibuat)}
            </p>
            {c.gagal && !adalahTeks(c) && c.alasan && <p className="text-sm text-slate-700">{c.alasan}</p>}
            {dikirim === c.id ? null : konfirmasi === c.id ? (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-slate-700">Hapus catatan ini?</span>
                <button type="button" className="tombol bg-red-600 text-sm text-white" onClick={() => void hapusCatatan(c.id)}>
                  Ya, hapus
                </button>
                <button type="button" className="tombol-garis text-sm" onClick={() => setKonfirmasi(null)}>
                  Batal
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                {c.gagal && !adalahTeks(c) && (
                  <button type="button" className="tombol-garis text-sm" disabled={proses} onClick={() => void kirimSekarang(c)}>
                    Kirim lagi
                  </button>
                )}
                {c.gagal && adalahTeks(c) && onPerbaiki && (
                  <button type="button" className="tombol-garis text-sm" disabled={kotakTerisi} onClick={() => onPerbaiki(c)}>
                    Perbaiki
                  </button>
                )}
                <button type="button" className="tombol-garis text-sm" onClick={() => setKonfirmasi(c.id)}>
                  Hapus
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {onPerbaiki && kotakTerisi && daftar.some((c) => c.gagal && adalahTeks(c)) && (
        <p className="text-xs text-slate-600">Kirim atau kosongkan dulu kotak isian sebelum memperbaiki catatan lain.</p>
      )}
      <p role="status" className="text-sm text-slate-700 empty:hidden">{pesan}</p>
      {onPerbaiki && daftar.some((c) => !c.gagal) && (
        <button type="button" className="tombol-utama w-full text-sm" disabled={proses} onClick={() => void kirimSekarang()}>
          <Ikon nama="kirim" /> {proses ? "Mengirim…" : "Kirim sekarang"}
        </button>
      )}
    </section>
  );
}
