"use client";

import { useActionState, useState } from "react";
import { buatPekerjaan } from "@/app/actions";
import { Ikon } from "@/components/ikon";
import { IsianTandaTerima, siapkanFotoPerangkat } from "@/components/isian-tanda-terima";
import { Judul } from "@/components/umum";
import { rupiah } from "@/lib/domain/uang";

type SaranTarif = {
  tarifDisarankan: number;
  estimasiSparepart: number;
  jumlahRiwayat: number;
  tokoTermurah: { toko: string; item: string; harga: number } | null;
  stokCocok: { nama: string; qty: number }[];
};

export default function PekerjaanBaru() {
  const [hasil, aksi, proses] = useActionState(async (prev: Awaited<ReturnType<typeof buatPekerjaan>>, fd: FormData) => {
    if (!(await siapkanFotoPerangkat(fd))) fd.set("foto_gagal", "1");
    return buatPekerjaan(prev, fd);
  }, null);
  const [perangkat, setPerangkat] = useState("");
  const [kerusakan, setKerusakan] = useState("");
  const [tarif, setTarif] = useState("0");
  const [saran, setSaran] = useState<SaranTarif | null>(null);
  const [memuatSaran, setMemuatSaran] = useState(false);
  const [galatSaran, setGalatSaran] = useState<string | null>(null);

  async function cekSaranTarif() {
    if (!perangkat.trim()) {
      setGalatSaran("Isi jenis perangkat terlebih dahulu (mis. TV, Kulkas, HP, AC).");
      return;
    }
    setMemuatSaran(true);
    setGalatSaran(null);
    try {
      const res = await fetch("/api/tarif", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ perangkat, kerusakan }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGalatSaran(data?.error || "Gagal menghitung saran tarif.");
      } else {
        setSaran(data as SaranTarif);
      }
    } catch {
      setGalatSaran("Tidak dapat terhubung ke server.");
    } finally {
      setMemuatSaran(false);
    }
  }

  return (
    <>
      <Judul sub="Catat perangkat pelanggan yang masuk">Pekerjaan Baru</Judul>
      <form action={aksi} className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6">
        <div className="kartu space-y-3 lg:col-span-7">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Isian nama="pelanggan" label="Nama pelanggan" wajib placeholder="Bu Rina" />
            <Isian nama="no_hp" label="No. HP" tipe="tel" placeholder="0812…" />
          </div>
          <label className="block">
            <span className="label">
              Perangkat<span className="text-red-700" aria-hidden> *</span>
            </span>
            <input
              name="perangkat"
              type="text"
              className="input"
              placeholder="TV LED 32 inci"
              value={perangkat}
              onChange={(e) => setPerangkat(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="label">Kerusakan</span>
            <input
              name="kerusakan"
              type="text"
              className="input"
              placeholder="Mati total, bagian power"
              value={kerusakan}
              onChange={(e) => setKerusakan(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="label">Tarif jasa (Rp)</span>
            <input
              name="tarif_jasa"
              type="number"
              className="input"
              placeholder="150000"
              inputMode="numeric"
              min={0}
              value={tarif}
              onChange={(e) => setTarif(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="label">Harga sparepart ke pelanggan (Rp)</span>
            <input name="harga_sparepart" type="number" className="input" placeholder="0" inputMode="numeric" min={0} defaultValue="0" />
            <span className="mt-1 block text-xs text-slate-500">Harga jual sparepart yang ditagihkan, bukan harga beli. Bisa diisi nanti.</span>
          </label>
          <label className="block">
            <span className="label">Janji selesai (opsional)</span>
            <input name="janji_selesai" type="date" className="input" />
            <span className="mt-1 block text-xs text-slate-500">Tanggal yang dijanjikan ke pelanggan. Muncul di tanda terima.</span>
          </label>
          <IsianTandaTerima />

          {hasil && !hasil.ok && (
            <p role="alert" className="text-sm font-medium text-red-700">
              {hasil.pesan}
            </p>
          )}
          <button className="tombol-utama w-full" disabled={proses}>
            {proses ? "Menyimpan…" : "Simpan Pekerjaan"}
          </button>
        </div>

        <aside className="kartu space-y-3 lg:col-span-5" aria-label="Asisten penetapan tarif">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="pola-gelap grid h-9 w-9 shrink-0 place-items-center rounded-xl text-kuning">
                <Ikon nama="agen" className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-sm font-bold text-brand">Asisten Penetapan Tarif</h2>
                <p className="text-xs text-slate-500">Hitung tarif minimal agar untung sehat</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void cekSaranTarif()}
              disabled={memuatSaran}
              className="tombol-garis min-h-9 shrink-0 px-3 text-xs"
            >
              {memuatSaran ? "Menghitung…" : "Saran Tarif"}
            </button>
          </div>

          {!saran && !galatSaran && (
            <p className="rounded-xl bg-latar p-3 text-xs leading-relaxed text-slate-600 ring-1 ring-brand/10">
              Isi jenis perangkat dan kerusakan, lalu tekan <strong>Saran Tarif</strong> untuk melihat estimasi biaya sparepart, toko termurah, dan stok sisa.
            </p>
          )}

          {galatSaran && <p className="text-xs text-red-700">{galatSaran}</p>}

          {saran && (
            <div className="space-y-2.5 rounded-xl bg-latar p-3 text-xs text-slate-700 ring-1 ring-brand/10">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-slate-500">
                    {saran.jumlahRiwayat > 0
                      ? `Dari ${saran.jumlahRiwayat} servis serupa (sparepart rata-rata ${rupiah(saran.estimasiSparepart)})`
                      : "Belum ada riwayat serupa (estimasi margin sehat minimal Rp100.000)"}
                  </p>
                  <p className="mt-0.5 font-display text-lg font-bold text-brand">
                    Tarif minimal: {rupiah(saran.tarifDisarankan)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTarif(String(saran.tarifDisarankan))}
                  className="tombol-aksen min-h-9 shrink-0 px-3 text-xs"
                >
                  Pakai
                </button>
              </div>
              {saran.tokoTermurah && (
                <p className="flex items-center gap-1.5 text-slate-600">
                  <Ikon nama="tren" className="h-3.5 w-3.5 shrink-0 text-brand" />
                  <span>
                    Toko termurah: <strong>{saran.tokoTermurah.toko}</strong> ({saran.tokoTermurah.item}{" "}
                    {rupiah(saran.tokoTermurah.harga)})
                  </span>
                </p>
              )}
              {saran.stokCocok.length > 0 && (
                <p className="flex items-center gap-1.5 text-oranye-tua">
                  <Ikon nama="kotak" className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Ada sisa di stok: {saran.stokCocok.map((s) => `${s.nama} (${s.qty} pcs)`).join(", ")}
                  </span>
                </p>
              )}
            </div>
          )}
        </aside>
      </form>
    </>
  );
}

function Isian({
  nama,
  label,
  tipe = "text",
  wajib,
  placeholder,
}: {
  nama: string;
  label: string;
  tipe?: string;
  wajib?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="label">
        {label}
        {wajib && <span className="text-red-700" aria-hidden> *</span>}
      </span>
      <input name={nama} type={tipe} className="input" placeholder={placeholder} />
    </label>
  );
}
