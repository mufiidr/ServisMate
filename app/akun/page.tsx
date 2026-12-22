import { Suspense } from "react";
import { PanelAkun } from "@/components/panel-akun";
import { ProfilAkun } from "@/components/profil-akun";
import { Judul, Memuat } from "@/components/umum";
import { profilSaya, statusAkun } from "@/lib/data";

export const metadata = { title: "Akun" };

const PESAN_EMAIL = {
  ok: { pesan: "Email terverifikasi.", ok: true },
  gagal: { pesan: "Link konfirmasi tidak valid atau sudah kedaluwarsa." },
} as const;

export default function AkunPage({ searchParams }: PageProps<"/akun">) {
  return (
    <div className="mx-auto w-full max-w-sm space-y-5">
      <Suspense fallback={<Memuat baris={4} />}>
        <IsiAkun searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function IsiAkun({ searchParams }: Pick<PageProps<"/akun">, "searchParams">) {
  const [status, profil, { email }] = await Promise.all([statusAkun(), profilSaya(), searchParams]);
  if (!status) {
    return (
      <>
        <Judul>Akun</Judul>
        <p className="kartu text-sm text-slate-600">Akun belum tersedia di mode penyimpanan lokal.</p>
      </>
    );
  }
  if (!status.anonim && profil) {
    const pesan = email === "ok" || email === "gagal" ? PESAN_EMAIL[email] : null;
    return (
      <>
        <Judul sub="Lengkapi profil dan atur keamanan akunmu">Profil</Judul>
        <ProfilAkun profil={profil} pesan={pesan} />
      </>
    );
  }
  return (
    <>
      <Judul sub="Simpan data kamu ke akun supaya aman dan bisa dibuka di HP lain">Akun</Judul>
      <PanelAkun />
    </>
  );
}
