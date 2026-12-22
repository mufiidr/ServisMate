"use client";

import { useActionState, useEffect, useRef, useState, startTransition } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { simpanProfil, ubahKeamanan, type HasilProfil } from "@/app/akun/aksi-profil";
import { Pesan, TombolKeluar } from "@/components/panel-akun";
import type { Profil } from "@/lib/data";
import { potongGambar } from "@/lib/foto";

const KELAS_ISIAN = "mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800";

function Isian(
  props: { label: string; name: string; defaultValue?: string | null; bantuan?: string } & Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "defaultValue"
  >,
) {
  const { label, defaultValue, bantuan, ...rest } = props;
  return (
    <label className="block text-xs font-semibold text-slate-700">
      {label}
      <input {...rest} defaultValue={defaultValue ?? ""} className={KELAS_ISIAN} />
      {bantuan && <span className="mt-1 block font-normal text-slate-500">{bantuan}</span>}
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

/** Jendela "Atur foto": geser, zoom (slider atau cubit), lalu potong 512 × 512 (spec: Atur potongan foto). */
function AturFoto({ src, onPakai, onBatal }: { src: string; onPakai: (b: Blob) => void; onBatal: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [posisi, setPosisi] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [galat, setGalat] = useState(false);

  useEffect(() => ref.current?.showModal(), []);

  async function pakai() {
    if (!area) return;
    try {
      onPakai(await potongGambar(src, area));
    } catch {
      setGalat(true);
    }
  }

  return (
    <dialog
      ref={ref}
      onCancel={onBatal}
      aria-labelledby="judul-atur-foto"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-4 text-slate-800 shadow-xl backdrop:bg-slate-900/60"
    >
      <h2 id="judul-atur-foto" className="mb-3 font-display text-lg font-bold text-brand">Atur foto</h2>
      <div className="relative h-72 overflow-hidden rounded-xl bg-slate-900">
        <Cropper
          image={src}
          crop={posisi}
          zoom={zoom}
          aspect={1}
          cropShape="round"
          showGrid={false}
          onCropChange={setPosisi}
          onZoomChange={setZoom}
          onCropComplete={(_, piksel) => setArea(piksel)}
        />
      </div>
      <label className="mt-3 block text-xs font-semibold text-slate-700">
        Zoom
        <input
          type="range"
          min={1}
          max={3}
          step={0.05}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="mt-2 h-11 w-full accent-brand"
        />
      </label>
      <p className="text-xs text-slate-500">Geser foto untuk mengatur posisi. Di HP, cubit dengan dua jari untuk zoom.</p>
      {galat && <p role="alert" className="mt-2 text-xs font-medium text-red-700">Foto tidak bisa dipotong. Coba foto lain.</p>}
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={pakai} disabled={!area} className="tombol-utama min-h-11 flex-1 px-4 text-sm disabled:opacity-60">
          Pakai foto
        </button>
        <button type="button" onClick={onBatal} className="tombol-garis min-h-11 flex-1 px-4 text-sm">
          Batal
        </button>
      </div>
    </dialog>
  );
}

function KepalaProfil({ profil, foto, hapus, onFoto, onHapus }: {
  profil: Profil;
  foto: string | null;
  hapus: boolean;
  onFoto: (b: Blob) => void;
  onHapus: () => void;
}) {
  const [mentah, setMentah] = useState<string | null>(null);
  const pilih = useRef<HTMLInputElement>(null);
  const tampil = foto ?? (hapus ? null : profil.fotoUrl);

  function tutup() {
    if (mentah) URL.revokeObjectURL(mentah);
    setMentah(null);
    if (pilih.current) pilih.current.value = "";
  }

  return (
    <section className="kartu space-y-3" aria-label="Profil">
      <div className="flex items-center gap-3">
        {tampil ? (
          // eslint-disable-next-line @next/next/no-img-element -- signed URL privat atau blob lokal, tidak lewat optimasi gambar
          <img src={tampil} alt="Foto profil" className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-brand/15" />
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
      <div className="flex flex-wrap items-center gap-2">
        <label className="tombol-garis min-h-11 cursor-pointer px-4 text-sm">
          Ganti foto
          <input
            ref={pilih}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) setMentah(URL.createObjectURL(file));
            }}
          />
        </label>
        {tampil && (
          <button type="button" onClick={onHapus} className="min-h-11 px-2 text-sm font-semibold text-red-700">
            Hapus foto
          </button>
        )}
      </div>
      {(foto || (hapus && profil.fotoUrl)) && (
        <p className="text-xs text-amber-700">Foto baru tersimpan setelah kamu menekan &quot;Simpan profil&quot;.</p>
      )}
      {mentah && (
        <AturFoto
          src={mentah}
          onBatal={tutup}
          onPakai={(b) => {
            onFoto(b);
            tutup();
          }}
        />
      )}
    </section>
  );
}

const LENCANA = "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1";

/** Alamat yang masih menunggu konfirmasi sengaja tidak ditampilkan (spec: Email opsional dengan verifikasi). */
function StatusEmail({ email, menunggu }: { email: string | null; menunggu: boolean }) {
  return (
    <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700 ring-1 ring-slate-100">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-700">Email</p>
        {email ? (
          <span className={`${LENCANA} bg-emerald-50 text-emerald-700 ring-emerald-200`}>Terverifikasi</span>
        ) : menunggu ? (
          <span className={`${LENCANA} bg-amber-50 text-amber-800 ring-amber-200`}>Menunggu konfirmasi</span>
        ) : null}
      </div>
      {email ? <p className="break-all font-medium">{email}</p> : !menunggu && <p className="text-slate-500">Belum ada email</p>}
      {menunggu && (
        <p className="text-xs text-amber-800">
          {email ? "Email baru menunggu konfirmasi. " : ""}Buka kotak masuk emailmu dan klik link konfirmasi.
        </p>
      )}
    </div>
  );
}

function Bagian({ judul, children }: { judul: string; children: React.ReactNode }) {
  const id = `judul-${judul.toLowerCase()}`;
  return (
    <section className="kartu space-y-3" aria-labelledby={id}>
      <h2 id={id} className="font-display text-sm font-bold text-brand">{judul}</h2>
      {children}
    </section>
  );
}

/** Kirim form lewat onSubmit (bukan action) supaya React tidak mengosongkan isian saat ada error. */
function kirimForm(e: React.FormEvent<HTMLFormElement>, kirim: (fd: FormData) => void, isi?: (fd: FormData) => void) {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  isi?.(fd);
  startTransition(() => kirim(fd));
}

function kosongkan(form: HTMLFormElement | null, nama: string[]) {
  for (const n of nama) {
    const el = form?.elements.namedItem(n);
    if (el instanceof HTMLInputElement) el.value = "";
  }
}

/** Username dan password disimpan terpisah dari profil (spec: Dua tombol simpan di profil). */
function KartuKeamanan({ username }: { username: string }) {
  const [buka, setBuka] = useState(false);
  const [hasil, kirim, sibuk] = useActionState(async (prev: HasilProfil, fd: FormData) => {
    const r = await ubahKeamanan(prev, fd);
    if (r?.ok) setBuka(false);
    return r;
  }, null);

  if (!buka) {
    return (
      <Bagian judul="Keamanan">
        {hasil?.ok && <Pesan hasil={hasil} />}
        <button type="button" onClick={() => setBuka(true)} aria-expanded={false} className="tombol-garis min-h-11 w-full px-4 text-sm">
          Ubah Username dan Password
        </button>
      </Bagian>
    );
  }

  return (
    <form onSubmit={(e) => kirimForm(e, kirim)}>
      <Bagian judul="Keamanan">
        <Isian
          label="Username"
          name="username"
          defaultValue={username}
          required
          maxLength={20}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
        />
        <Isian
          label="Password baru"
          name="password_baru"
          type="password"
          maxLength={72}
          autoComplete="new-password"
          bantuan="Kosongkan bila tidak ingin mengganti password."
        />
        <Isian label="Password lama" name="password_lama" type="password" maxLength={72} autoComplete="current-password" bantuan="Wajib diisi hanya bila mengganti password." />
        {!hasil?.ok && <Pesan hasil={hasil} />}
        <div className="flex gap-2">
          <button type="submit" disabled={sibuk} className="tombol-utama min-h-11 flex-1 px-4 text-sm disabled:opacity-60">
            {sibuk ? "Menyimpan…" : "Simpan"}
          </button>
          <button type="button" onClick={() => setBuka(false)} disabled={sibuk} className="tombol-garis min-h-11 flex-1 px-4 text-sm disabled:opacity-60">
            Batal
          </button>
        </div>
      </Bagian>
    </form>
  );
}

/** Halaman profil: form profil (foto, biodata, email) dan form keamanan terpisah (spec profil-pengguna). */
export function ProfilAkun({ profil, pesan }: { profil: Profil; pesan?: HasilProfil }) {
  const [foto, setFoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [hapus, setHapus] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const [hasil, kirim, sibuk] = useActionState(async (prev: HasilProfil, fd: FormData) => {
    const r = await simpanProfil(prev, fd);
    if (r?.ok) {
      // Data baru datang dari server; kosongkan isian sekali pakai.
      kosongkan(form.current, ["email"]);
      setFoto((f) => {
        if (f) URL.revokeObjectURL(f.url);
        return null;
      });
      setHapus(false);
    }
    return r;
  }, null);

  function lampirkanFoto(fd: FormData) {
    if (foto) fd.set("foto", foto.blob, "avatar.jpg");
    else if (hapus) fd.set("hapus_foto", "1");
  }

  return (
    <div className="space-y-4">
      {!hasil && <Pesan hasil={pesan ?? null} />}
      <form ref={form} onSubmit={(e) => kirimForm(e, kirim, lampirkanFoto)} className="space-y-4">
        <KepalaProfil
          profil={profil}
          foto={foto?.url ?? null}
          hapus={hapus}
          onFoto={(blob) => {
            setFoto((f) => {
              if (f) URL.revokeObjectURL(f.url);
              return { blob, url: URL.createObjectURL(blob) };
            });
            setHapus(false);
          }}
          onHapus={() => {
            setFoto((f) => {
              if (f) URL.revokeObjectURL(f.url);
              return null;
            });
            setHapus(true);
          }}
        />
        <Bagian judul="Biodata">
          <Isian label="Nama lengkap" name="nama_lengkap" defaultValue={profil.nama_lengkap} maxLength={80} autoComplete="name" />
          <Isian label="Nama usaha/bengkel" name="nama_usaha" defaultValue={profil.nama_usaha} maxLength={80} autoComplete="organization" />
          <Isian label="No. HP/WhatsApp" name="no_hp" defaultValue={profil.no_hp} maxLength={20} inputMode="tel" autoComplete="tel" />
          <Isian label="Alamat usaha" name="alamat" defaultValue={profil.alamat} maxLength={200} autoComplete="street-address" />
          <StatusEmail email={profil.email} menunggu={!!profil.emailMenunggu} />
          <Isian
            label={profil.email ? "Email baru" : "Email"}
            name="email"
            type="email"
            maxLength={254}
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            bantuan="Tidak wajib. Kami kirim link konfirmasi; setelah itu kamu bisa masuk memakai email ini."
          />
        </Bagian>
        <Pesan hasil={hasil} />
        <button type="submit" disabled={sibuk} className="tombol-utama min-h-11 w-full px-4 text-sm disabled:opacity-60">
          {sibuk ? "Menyimpan…" : "Simpan profil"}
        </button>
      </form>
      <KartuKeamanan username={profil.username} />
      <TombolKeluar />
    </div>
  );
}
