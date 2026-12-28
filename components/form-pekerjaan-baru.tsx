"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Ikon } from "@/components/ikon";
import { IsianPerangkat, IsianRupiah, IsianTelepon } from "@/components/isian-pekerjaan";
import { IsianTandaTerima } from "@/components/isian-tanda-terima";
import { useTambah } from "@/components/pakai-tambah";
import { rupiah } from "@/lib/domain/uang";

type SaranTarif = {
  tarifDisarankan: number;
  estimasiSparepart: number;
  jumlahRiwayat: number;
  tokoTermurah: { toko: string; item: string; harga: number } | null;
  stokCocok: { nama: string; qty: number }[];
};

/** Form pekerjaan baru; `offline` menyembunyikan asisten tarif yang butuh server. */
export function FormPekerjaanBaru({ offline = false }: { offline?: boolean }) {
  const [versi, setVersi] = useState(0);
  const [tersimpan, setTersimpan] = useState("");
  return (
    <>
      {/* Isiannya menyimpan state sendiri, jadi dikosongkan dengan memasang ulang formnya. */}
      <Formulir
        key={versi}
        offline={offline}
        onMengisi={() => setTersimpan("")}
        onTersimpan={(pesan) => {
          setTersimpan(pesan);
          setVersi((v) => v + 1);
        }}
      />
      {tersimpan && (
        <p role="status" className="text-sm font-medium text-emerald-700">
          {tersimpan}
        </p>
      )}
    </>
  );
}

function Formulir({ offline, onMengisi, onTersimpan }: { offline: boolean; onMengisi: () => void; onTersimpan: (pesan: string) => void }) {
  const router = useRouter();
  const [hasil, proses, form] = useTambah("pekerjaan");
  useEffect(() => {
    if (!hasil?.ok) return;
    onTersimpan(hasil.pesan);
    // Halaman detail hanya menampilkan peringatan foto bila fotonya memang tidak tersimpan.
    if (!hasil.diHp) router.push(`/pekerjaan/${hasil.id}${hasil.berfoto ? "?foto=gagal" : ""}`);
  }, [hasil]); // eslint-disable-line react-hooks/exhaustive-deps -- sekali untuk setiap hasil
  const [perangkat, setPerangkat] = useState("");
  const [kerusakan, setKerusakan] = useState("");
  const [tarif, setTarif] = useState(0);
  const [saran, setSaran] = useState<SaranTarif | null>(null);
  const [memuatSaran, setMemuatSaran] = useState(false);
  const [galatSaran, setGalatSaran] = useState<string | null>(null);

  async function cekSaranTarif() {
    if (!perangkat.trim()) {
      setGalatSaran("Pilih perangkat terlebih dahulu.");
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
      <form {...form} onInput={onMengisi} className={offline ? "" : "grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6"}>
        <div className="kartu space-y-3 lg:col-span-7">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Isian nama="pelanggan" label="Nama Pelanggan" wajib placeholder="Contoh: Bu Rina" />
            <IsianTelepon />
          </div>
          <IsianPerangkat onNilai={setPerangkat} />
          <label className="block">
            <span className="label">Kerusakan</span>
            <input
              name="kerusakan"
              type="text"
              className="input"
              placeholder="Contoh: Mati total"
              value={kerusakan}
              onChange={(e) => setKerusakan(e.target.value)}
            />
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <IsianRupiah nama="tarif_jasa" label="Tarif Jasa" keterangan="Bisa diisi nanti." nilai={tarif} onNilai={setTarif} />
            <IsianRupiah nama="harga_sparepart" label="Harga Spare Part" keterangan="Harga jual spare part ke pelanggan. Bisa diisi nanti." />
          </div>
          <label className="block">
            <span className="label">Jadwal Pengambilan</span>
            <input name="janji_selesai" type="date" className="input" />
            <span className="mt-1 block text-xs text-slate-500">Tanggal pelanggan bisa mengambil perangkat. Muncul di tanda terima.</span>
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

        {!offline && (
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
              Isi jenis perangkat dan kerusakan, lalu tekan <strong>Saran Tarif</strong> untuk melihat estimasi biaya spare part, toko termurah, dan stok sisa.
            </p>
          )}

          {galatSaran && <p className="text-xs text-red-700">{galatSaran}</p>}

          {saran && (
            <div className="space-y-2.5 rounded-xl bg-latar p-3 text-xs text-slate-700 ring-1 ring-brand/10">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-slate-500">
                    {saran.jumlahRiwayat > 0
                      ? `Dari ${saran.jumlahRiwayat} servis serupa (spare part rata-rata ${rupiah(saran.estimasiSparepart)})`
                      : "Belum ada riwayat serupa (estimasi margin sehat minimal Rp100.000)"}
                  </p>
                  <p className="mt-0.5 font-display text-lg font-bold text-brand">
                    Tarif minimal: {rupiah(saran.tarifDisarankan)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTarif(saran.tarifDisarankan)}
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
        )}
      </form>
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
