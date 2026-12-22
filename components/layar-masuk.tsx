"use client";

import { useActionState, useState } from "react";
import { daftarDariLayar, masukDariLayar, masukTamu } from "@/app/atur/aksi-akun";
import { Logo } from "@/components/ikon";
import { Isian, Pesan, TombolKirim } from "@/components/panel-akun";

type Mode = "awal" | "masuk" | "daftar";

/** Pilihan pertama bagi perangkat tanpa sesi: coba tanpa akun, masuk, atau daftar. */
export function LayarMasuk({ lokal, emailGagal }: { lokal: boolean; emailGagal: boolean }) {
  const [mode, setMode] = useState<Mode>("awal");
  const [hasilTamu, kirimTamu] = useActionState(masukTamu, null);
  const [hasilMasuk, kirimMasuk] = useActionState(masukDariLayar, null);
  const [hasilDaftar, kirimDaftar] = useActionState(daftarDariLayar, null);
  // Akun sudah jadi tetapi masuk otomatis gagal: lanjutkan di form masuk.
  const sudahJadi = mode === "daftar" && hasilDaftar?.masuk;
  const tampil: Mode = sudahJadi ? "masuk" : mode;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <Logo />
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-brand">ServisMate</h1>
          <p className="mt-1 text-sm text-slate-600">Rekan AI pembukuan teknisi servis</p>
        </div>
      </div>

      {emailGagal && tampil === "awal" && <Pesan hasil={{ pesan: "Link konfirmasi tidak valid atau sudah kedaluwarsa." }} />}

      {tampil === "awal" && (
        <section className="kartu space-y-4" aria-label="Pilih cara memakai ServisMate">
          <form action={kirimTamu} className="space-y-2">
            <Pesan hasil={hasilTamu} />
            <TombolKirim className="tombol-utama w-full">Coba Tanpa Akun</TombolKirim>
            <p className="text-center text-xs text-slate-600">Data hanya bisa dibuka di HP ini.</p>
          </form>
          {lokal ? (
            <p className="text-center text-xs text-slate-600">Akun belum tersedia di mode penyimpanan lokal.</p>
          ) : (
            <div className="space-y-1 border-t border-slate-200 pt-4">
              <button type="button" onClick={() => setMode("masuk")} className="tombol-garis min-h-11 w-full text-sm">
                Masuk
              </button>
              <button
                type="button"
                onClick={() => setMode("daftar")}
                className="min-h-11 w-full text-sm font-semibold text-brand underline underline-offset-2"
              >
                Belum punya akun? Daftar
              </button>
            </div>
          )}
        </section>
      )}

      {tampil === "masuk" && (
        <form action={kirimMasuk} className="kartu space-y-3" aria-labelledby="judul-form-masuk">
          <h2 id="judul-form-masuk" className="font-display text-lg font-bold text-brand">Masuk</h2>
          <Pesan hasil={hasilMasuk ?? (sudahJadi ? { pesan: hasilDaftar.pesan, ok: true } : null)} />
          <Isian mode="masuk" username={hasilMasuk?.username ?? (sudahJadi ? hasilDaftar.username : undefined)} />
          <Aksi kirim="Masuk" onKembali={() => setMode("awal")} />
        </form>
      )}

      {tampil === "daftar" && (
        <form action={kirimDaftar} className="kartu space-y-3" aria-labelledby="judul-form-daftar">
          <h2 id="judul-form-daftar" className="font-display text-lg font-bold text-brand">Daftar</h2>
          <Pesan hasil={hasilDaftar} />
          <Isian mode="daftar" username={hasilDaftar?.username} />
          <p className="text-xs text-slate-600">Simpan password kamu baik-baik. Lupa password hanya bisa diatur ulang oleh admin.</p>
          <Aksi kirim="Buat akun" onKembali={() => setMode("awal")} />
        </form>
      )}
    </div>
  );
}

function Aksi({ kirim, onKembali }: { kirim: string; onKembali: () => void }) {
  return (
    <div className="flex gap-2">
      <TombolKirim className="tombol-utama flex-1">{kirim}</TombolKirim>
      <button type="button" onClick={onKembali} className="tombol-garis min-h-11 px-4 text-sm">
        Kembali
      </button>
    </div>
  );
}
