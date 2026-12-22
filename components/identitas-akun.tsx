import { Ikon } from "@/components/ikon";
import { identitasMenu } from "@/lib/data";

/** Isi tautan akun di menu samping desktop (spec akun-pengguna: Identitas akun di menu desktop). */
export async function IdentitasAkun() {
  const akun = await identitasMenu();
  if (!akun) return <AkunBawaan />;
  if (akun.anonim) return <Baris foto={<Ikon nama="akun" className="h-5 w-5" />} atas="Tamu" bawah="Buat akun" />;
  const atas = akun.nama || `@${akun.username}`;
  const foto = akun.fotoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- signed URL privat, tidak lewat optimasi gambar
    <img src={akun.fotoUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
  ) : (
    <span className="font-display font-bold text-kuning">{(akun.nama || akun.username).charAt(0).toUpperCase()}</span>
  );
  return <Baris foto={foto} atas={atas} bawah={akun.nama ? `@${akun.username}` : undefined} />;
}

export function AkunBawaan() {
  return (
    <>
      <Ikon nama="akun" className="h-5 w-5 shrink-0" />
      Akun
    </>
  );
}

function Baris({ foto, atas, bawah }: { foto: React.ReactNode; atas: string; bawah?: string }) {
  return (
    <>
      <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 ring-1 ring-white/20">{foto}</span>
      <span className="min-w-0">
        <span className="block truncate font-semibold">{atas}</span>
        {bawah && <span className="block truncate text-xs text-white/70">{bawah}</span>}
      </span>
    </>
  );
}
