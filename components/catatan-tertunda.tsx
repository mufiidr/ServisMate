"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Ikon } from "@/components/ikon";
import { akunTerakhir, aturAkunTerakhir, daftarCatatan, dengarkanAntrean, hapusCatatan, prosesAntrean, sedangDikirim, simpanCatatan, type Catatan } from "@/lib/antrean";

const JEDA_COBA_LAGI_MS = 60_000;
const JEDA_CEK_INTERNET_MS = 15_000;
// :not() karena Next menyimpan halaman yang sudah ditinggalkan di DOM dengan style display:none.
const adaHalamanOffline = () => Boolean(document.querySelector('[data-halaman-offline]:not([style*="none"])'));

/** Catatan tertunda milik akun yang sedang dipakai; `akun` null sebelum terbaca atau bila sudah keluar. */
export function useCatatanTertunda() {
  const [isi, setIsi] = useState<{ akun: string | null; daftar: Catatan[]; dikirim: string | null }>({ akun: null, daftar: [], dikirim: null });
  useEffect(() => {
    let aktif = true;
    const muat = () =>
      void daftarCatatan()
        .catch(() => [])
        .then((daftar) => aktif && setIsi({ akun: akunTerakhir(), daftar, dikirim: sedangDikirim() }));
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
export function PengirimCatatan({ pemilik }: { pemilik: string | null }) {
  const router = useRouter();
  const jalur = usePathname();
  const diMasuk = jalur === "/masuk";
  const { akun, daftar } = useCatatanTertunda();
  const [terkirim, setTerkirim] = useState({ jumlah: 0, jalur: "" });
  const adaMenunggu = daftar.some((c) => !c.gagal);

  useEffect(() => {
    // Tidak dijalankan di setiap pindah halaman: tab lama bisa menimpa akun yang baru masuk di tab lain.
    if (diMasuk) aturAkunTerakhir(null);
    else if (pemilik) aturAkunTerakhir(pemilik);
  }, [pemilik, diMasuk]);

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

/** Daftar catatan yang belum sampai ke server. Tanpa `onPerbaiki` (halaman offline) hanya bisa dihapus. */
export function DaftarCatatan({ onPerbaiki, kotakTerisi = false }: { onPerbaiki?: (c: Catatan) => void; kotakTerisi?: boolean }) {
  const { daftar, dikirim } = useCatatanTertunda();
  const [konfirmasi, setKonfirmasi] = useState<string | null>(null);
  const [proses, setProses] = useState(false);
  const [pesan, setPesan] = useState("");
  if (!daftar.length) return null;

  async function kirimSekarang() {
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
            <p className="text-sm break-words whitespace-pre-wrap text-slate-900">{c.teks}</p>
            <p className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className={`rounded-md px-2 py-0.5 font-bold ${c.gagal ? "bg-oranye-50 text-oranye-tua ring-1 ring-oranye/40" : "bg-kuning-50 text-brand ring-1 ring-kuning/60"}`}>
                {dikirim === c.id ? "Sedang dikirim…" : c.gagal ? "Belum dipahami asisten" : "Menunggu internet"}
              </span>
              {jam(c.dibuat)}
            </p>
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
                {c.gagal && onPerbaiki && (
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
      {onPerbaiki && kotakTerisi && daftar.some((c) => c.gagal) && (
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

export const PESAN_GAGAL_SIMPAN = "Catatan belum tersimpan. Jangan tutup halaman ini, lalu coba lagi saat online.";

/** Kembali ke halaman yang semula dibuka bila server terjangkau dan tidak ada teks yang akan hilang. */
async function kembaliOnline() {
  try {
    // HEAD tidak dijawab service worker, jadi hanya berhasil bila benar-benar tersambung.
    await fetch("/manifest.webmanifest", { method: "HEAD", cache: "no-store" });
  } catch {
    return;
  }
  // Pengguna bisa sudah pindah halaman selama menunggu jawaban.
  if (!adaHalamanOffline()) return;
  if (document.querySelector<HTMLTextAreaElement>("#teks-offline")?.value.trim()) return;
  if (location.pathname === "/offline") location.replace("/");
  else location.reload();
}

/** Kotak catat di halaman offline; hanya tampil bila akun di HP ini diketahui. */
export function CatatOffline() {
  const { akun } = useCatatanTertunda();
  const [teks, setTeks] = useState("");
  const [gagal, setGagal] = useState(false);

  // Dicek berkala juga: event "online" tidak muncul bila sinyal ada tetapi datanya sempat mati.
  useEffect(() => {
    const cek = () => {
      if (!document.hidden) void kembaliOnline();
    };
    const jeda = setInterval(cek, JEDA_CEK_INTERNET_MS);
    addEventListener("online", cek);
    document.addEventListener("visibilitychange", cek);
    return () => {
      clearInterval(jeda);
      removeEventListener("online", cek);
      document.removeEventListener("visibilitychange", cek);
    };
  }, []);

  if (!akun) return null;

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    try {
      await simpanCatatan({ id: crypto.randomUUID(), teks: teks.trim(), dibuat: new Date().toISOString() });
    } catch {
      setGagal(true);
      return;
    }
    setGagal(false);
    setTeks("");
    // Internet mungkin sudah kembali saat pengguna masih mengetik.
    void kembaliOnline();
  }

  return (
    <>
      <form onSubmit={(e) => void simpan(e)} className="kartu space-y-3 text-left">
        <label htmlFor="teks-offline" className="label">
          Catat dulu di sini
        </label>
        <p className="-mt-1 text-xs text-slate-600">Disimpan di HP ini dan dikirim otomatis saat online.</p>
        <textarea
          id="teks-offline"
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          rows={3}
          maxLength={500}
          className="input py-2"
          placeholder="Tadi beli kapasitor 15 ribu buat kulkas Pak Budi"
        />
        {gagal && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {PESAN_GAGAL_SIMPAN}
          </p>
        )}
        <button className="tombol-utama w-full" disabled={teks.trim().length < 3}>
          Simpan di HP
        </button>
      </form>
      <DaftarCatatan />
    </>
  );
}
