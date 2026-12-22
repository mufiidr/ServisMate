"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { daftarAkun, keluarAkun, masukAkun, type HasilAkun } from "@/app/atur/aksi-akun";
import { Ikon } from "@/components/ikon";
import type { StatusAkun } from "@/lib/data";

function TombolKirim({ children, className = "tombol-utama" }: { children: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${className} min-h-11 px-4 text-sm disabled:opacity-60`}>
      {pending ? "Memproses…" : children}
    </button>
  );
}

function Pesan({ hasil }: { hasil: HasilAkun }) {
  if (!hasil) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700 ring-1 ring-red-200">
      {hasil.pesan}
    </p>
  );
}

function Isian({ mode, username }: { mode: "daftar" | "masuk"; username?: string }) {
  const kelas = "mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800";
  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-slate-700">
        Username
        <input
          name="username"
          defaultValue={username}
          required
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={20}
          className={kelas}
        />
      </label>
      <label className="block text-xs font-semibold text-slate-700">
        Password
        <input
          name="password"
          type="password"
          required
          autoComplete={mode === "daftar" ? "new-password" : "current-password"}
          maxLength={72}
          className={kelas}
        />
      </label>
    </div>
  );
}

function SudahMasuk({ username }: { username: string }) {
  const [konfirmasi, setKonfirmasi] = useState(false);
  return (
    <section className="kartu space-y-3" aria-label="Status akun">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
            <Ikon nama="cek" className="h-5 w-5" />
          </span>
          <p className="min-w-0 break-words text-sm text-slate-700">
            Masuk sebagai <strong className="text-brand">{username}</strong>
          </p>
        </div>
        {!konfirmasi && (
          <button type="button" onClick={() => setKonfirmasi(true)} className="tombol-garis min-h-11 shrink-0 px-4 text-sm">
            Keluar
          </button>
        )}
      </div>
      {konfirmasi && (
        <div className="space-y-2 rounded-xl bg-latar p-3 ring-1 ring-brand/10">
          <p className="text-xs text-slate-700">Setelah keluar, HP ini kembali kosong sampai kamu masuk lagi. Lanjutkan?</p>
          <div className="flex flex-wrap gap-2">
            <form action={keluarAkun}>
              <TombolKirim>Ya, keluar</TombolKirim>
            </form>
            <button type="button" onClick={() => setKonfirmasi(false)} className="tombol-garis min-h-11 px-4 text-sm">
              Batal
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function Anonim() {
  const [mode, setMode] = useState<"daftar" | "masuk">("daftar");
  const [hasilDaftar, kirimDaftar] = useActionState(daftarAkun, null);
  const [hasilMasuk, kirimMasuk] = useActionState(masukAkun, null);

  return (
    <section className="kartu space-y-3" aria-label="Amankan data kamu">
      <div className="flex items-start gap-2.5">
        <span className="pola-gelap grid h-9 w-9 shrink-0 place-items-center rounded-xl text-kuning">
          <Ikon nama="garansi" className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-display text-sm font-bold text-brand">Amankan data kamu</h2>
          <p className="text-xs text-slate-600">
            Data kamu saat ini hanya tersimpan di HP ini. Buat akun supaya tidak hilang dan bisa dibuka di HP lain.
          </p>
        </div>
      </div>

      {mode === "daftar" ? (
        <form action={kirimDaftar} className="space-y-3">
          <Pesan hasil={hasilDaftar} />
          <Isian mode="daftar" username={hasilDaftar?.username} />
          <p className="text-xs text-slate-500">Simpan password kamu baik-baik. Lupa password hanya bisa diatur ulang oleh admin.</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <TombolKirim>Buat akun</TombolKirim>
            <button
              type="button"
              onClick={() => setMode("masuk")}
              className="min-h-11 text-left text-xs font-semibold text-brand underline underline-offset-2"
            >
              Sudah punya akun? Masuk
            </button>
          </div>
        </form>
      ) : (
        <form action={kirimMasuk} className="space-y-3">
          <p className="rounded-xl bg-latar p-3 text-xs text-slate-700 ring-1 ring-brand/10">
            Catatan yang dibuat di HP ini sebelum masuk tidak akan ikut pindah.
          </p>
          <Pesan hasil={hasilMasuk} />
          <Isian mode="masuk" username={hasilMasuk?.username} />
          <div className="flex flex-wrap gap-2">
            <TombolKirim>Masuk</TombolKirim>
            <button type="button" onClick={() => setMode("daftar")} className="tombol-garis min-h-11 px-4 text-sm">
              Batal
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

/** Kartu akun di halaman Atur: buat akun, masuk, atau keluar (spec akun-pengguna). */
export function PanelAkun({ status }: { status: StatusAkun }) {
  return status.anonim || !status.username ? <Anonim /> : <SudahMasuk username={status.username} />;
}
