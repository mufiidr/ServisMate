"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { gantiPassword, gantiUsername, hapusFoto, kirimEmail, simpanBiodata, simpanFoto, type HasilProfil } from "@/app/akun/aksi-profil";
import { Pesan, TombolKeluar, TombolKirim } from "@/components/panel-akun";
import type { Profil } from "@/lib/data";
import { kompresGambar } from "@/lib/foto";

const KELAS_ISIAN = "mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800";

function Isian(
  props: { label: string; name: string; defaultValue?: string | null } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "defaultValue">,
) {
  const { label, defaultValue, ...rest } = props;
  return (
    <label className="block text-xs font-semibold text-slate-700">
      {label}
      <input {...rest} defaultValue={defaultValue ?? ""} className={KELAS_ISIAN} />
    </label>
  );
}

const inisial = (p: Profil) =>
  (p.nama_lengkap ?? p.username)
    .split(/[\s._]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((k) => k[0]!.toUpperCase())
    .join("");

function KepalaProfil({ profil }: { profil: Profil }) {
  const [hasil, setHasil] = useState<HasilProfil>(null);
  const [sibuk, mulai] = useTransition();
  const pilih = useRef<HTMLInputElement>(null);

  function unggah(file: File | undefined) {
    if (!file) return;
    mulai(async () => {
      try {
        const fd = new FormData();
        fd.set("foto", await kompresGambar(file, 512), "avatar.jpg");
        setHasil(await simpanFoto(fd));
      } catch {
        setHasil({ pesan: "Foto tidak bisa dibaca. Coba foto lain." });
      }
      if (pilih.current) pilih.current.value = "";
    });
  }

  return (
    <section className="kartu space-y-3" aria-label="Profil">
      <div className="flex items-center gap-3">
        {profil.fotoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- signed URL privat, tidak lewat optimasi gambar
          <img src={profil.fotoUrl} alt="Foto profil" className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-brand/15" />
        ) : (
          <span aria-hidden className="pola-gelap grid h-16 w-16 shrink-0 place-items-center rounded-full font-display text-xl font-bold text-kuning">
            {inisial(profil)}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="truncate font-display text-lg font-bold text-brand">{profil.nama_lengkap ?? profil.username}</h2>
          <p className="truncate text-sm text-slate-600">@{profil.username}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <label className={`tombol-garis min-h-11 cursor-pointer px-4 text-sm ${sibuk ? "pointer-events-none opacity-60" : ""}`}>
          {sibuk ? "Memproses…" : "Ganti foto"}
          <input ref={pilih} type="file" accept="image/*" className="sr-only" onChange={(e) => unggah(e.target.files?.[0])} />
        </label>
        {profil.fotoUrl && (
          <button
            type="button"
            disabled={sibuk}
            onClick={() => mulai(async () => setHasil(await hapusFoto()))}
            className="min-h-11 px-2 text-sm font-semibold text-red-700 disabled:opacity-60"
          >
            Hapus foto
          </button>
        )}
      </div>
      <Pesan hasil={hasil} />
    </section>
  );
}

function KartuBiodata({ profil }: { profil: Profil }) {
  const [hasil, kirim] = useActionState(simpanBiodata, null);
  return (
    <section className="kartu space-y-3" aria-labelledby="judul-biodata">
      <h2 id="judul-biodata" className="font-display text-sm font-bold text-brand">Biodata</h2>
      <form action={kirim} className="space-y-3">
        <Pesan hasil={hasil} />
        <Isian label="Nama lengkap" name="nama_lengkap" defaultValue={profil.nama_lengkap} maxLength={80} autoComplete="name" />
        <Isian label="Nama usaha/bengkel" name="nama_usaha" defaultValue={profil.nama_usaha} maxLength={80} autoComplete="organization" />
        <Isian label="No. HP/WhatsApp" name="no_hp" defaultValue={profil.no_hp} maxLength={20} inputMode="tel" autoComplete="tel" />
        <Isian label="Alamat usaha" name="alamat" defaultValue={profil.alamat} maxLength={200} autoComplete="street-address" />
        <p className="text-xs text-slate-500">Semua isian boleh dikosongkan.</p>
        <TombolKirim>Simpan biodata</TombolKirim>
      </form>
    </section>
  );
}

function KartuEmail({ profil }: { profil: Profil }) {
  const [hasil, kirim] = useActionState(kirimEmail, null);
  return (
    <section className="kartu space-y-3" aria-labelledby="judul-email">
      <h2 id="judul-email" className="font-display text-sm font-bold text-brand">Email</h2>
      <div className="space-y-1 text-sm text-slate-700">
        {profil.email ? (
          <p className="flex flex-wrap items-center gap-2 break-all">
            {profil.email}
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
              Terverifikasi
            </span>
          </p>
        ) : (
          <p>Belum ada email</p>
        )}
        {profil.emailMenunggu && <p className="break-all text-xs text-amber-700">Menunggu konfirmasi: {profil.emailMenunggu}</p>}
        <p className="text-xs text-slate-500">Email tidak wajib. Setelah dikonfirmasi, kamu bisa masuk memakai email ini.</p>
      </div>
      <form action={kirim} className="space-y-3">
        <Pesan hasil={hasil} />
        <Isian
          label={profil.email ? "Email baru" : "Email"}
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
        />
        <TombolKirim>Kirim link konfirmasi</TombolKirim>
      </form>
    </section>
  );
}

function Lipat({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-xl ring-1 ring-brand/10">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-3 text-sm font-semibold text-slate-700">
        {judul}
        <span aria-hidden className="text-slate-400 transition group-open:rotate-90">›</span>
      </summary>
      <div className="px-3 pb-3">{children}</div>
    </details>
  );
}

function KartuKeamanan({ profil }: { profil: Profil }) {
  const [hasilUser, kirimUser] = useActionState(gantiUsername, null);
  const [hasilSandi, kirimSandi] = useActionState(gantiPassword, null);
  return (
    <section className="kartu space-y-3" aria-labelledby="judul-keamanan">
      <h2 id="judul-keamanan" className="font-display text-sm font-bold text-brand">Keamanan</h2>
      <Lipat judul="Ganti username">
        <form action={kirimUser} className="space-y-3">
          <Pesan hasil={hasilUser} />
          <Isian
            label="Username baru"
            name="username"
            defaultValue={profil.username}
            required
            maxLength={20}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
          />
          <TombolKirim>Simpan username</TombolKirim>
        </form>
      </Lipat>
      <Lipat judul="Ganti password">
        <form action={kirimSandi} className="space-y-3">
          <Pesan hasil={hasilSandi} />
          <Isian label="Password lama" name="password_lama" type="password" required maxLength={72} autoComplete="current-password" />
          <Isian label="Password baru" name="password_baru" type="password" required maxLength={72} autoComplete="new-password" />
          <TombolKirim>Simpan password</TombolKirim>
        </form>
      </Lipat>
      <TombolKeluar />
    </section>
  );
}

/** Halaman profil pengguna yang sudah masuk (spec profil-pengguna). */
export function ProfilAkun({ profil, pesan }: { profil: Profil; pesan?: HasilProfil }) {
  return (
    <div className="space-y-4">
      <Pesan hasil={pesan ?? null} />
      <KepalaProfil profil={profil} />
      <KartuBiodata profil={profil} />
      <KartuEmail profil={profil} />
      <KartuKeamanan profil={profil} />
    </div>
  );
}
