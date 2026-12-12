"use client";

import { useActionState } from "react";
import { buatPekerjaan } from "@/app/actions";
import { Judul } from "@/components/umum";

export default function PekerjaanBaru() {
  const [hasil, aksi, proses] = useActionState(buatPekerjaan, null);
  return (
    <>
      <Judul sub="Catat perangkat pelanggan yang masuk">Pekerjaan Baru</Judul>
      <form action={aksi} className="kartu space-y-3">
        <Isian nama="pelanggan" label="Nama pelanggan" wajib placeholder="Bu Rina" />
        <Isian nama="no_hp" label="No. HP" tipe="tel" placeholder="0812…" />
        <Isian nama="perangkat" label="Perangkat" wajib placeholder="TV LED 32 inci" />
        <Isian nama="kerusakan" label="Kerusakan" placeholder="Mati total, bagian power" />
        <Isian nama="tarif_jasa" label="Tarif jasa (Rp)" tipe="number" placeholder="150000" />
        {hasil && !hasil.ok && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {hasil.pesan}
          </p>
        )}
        <button className="tombol-utama w-full" disabled={proses}>
          {proses ? "Menyimpan…" : "Simpan Pekerjaan"}
        </button>
      </form>
    </>
  );
}

function Isian({ nama, label, tipe = "text", wajib, placeholder }: { nama: string; label: string; tipe?: string; wajib?: boolean; placeholder?: string }) {
  return (
    <label className="block">
      <span className="label">
        {label}
        {wajib && <span className="text-red-700" aria-hidden> *</span>}
      </span>
      <input
        name={nama}
        type={tipe}
        className="input"
        placeholder={placeholder}
        inputMode={tipe === "number" ? "numeric" : undefined}
        min={tipe === "number" ? 0 : undefined}
        defaultValue={tipe === "number" ? 0 : undefined}
      />
    </label>
  );
}
