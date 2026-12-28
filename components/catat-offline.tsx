"use client";

import { useCallback, useEffect, useState } from "react";
import { DaftarCatatan, useCatatanTertunda } from "@/components/catatan-tertunda";
import { FormPekerjaanBaru } from "@/components/form-pekerjaan-baru";
import { adaHalamanOffline, catatAwal, halamanOfflineTerisi } from "@/components/halaman-offline";
import { Ikon, type NamaIkon } from "@/components/ikon";
import type { HasilKirim } from "@/components/pakai-tambah";
import { FormKategori, FormStok, FormToko } from "@/components/panel-atur";
import { CatatCepat, FotoStruk } from "@/components/panel-catat";
import { FormGaransi } from "@/components/panel-garansi";
import { FormPembayaran } from "@/components/panel-pembayaran";
import { FormPakaiStok } from "@/components/panel-stok-pekerjaan";
import { PESAN_GAGAL_SIMPAN, simpanCatatan } from "@/lib/antrean";
import { STATUS_AKTIF, type StatusPekerjaan } from "@/lib/domain/pekerjaan";
import { KATEGORI_KELUAR, rupiah } from "@/lib/domain/uang";
import type { PilihanHp } from "@/lib/pilihan";

const JEDA_CEK_INTERNET_MS = 15_000;

/** Kembali ke halaman yang semula dibuka bila server terjangkau dan tidak ada isian yang akan hilang. */
async function kembaliOnline() {
  try {
    // HEAD tidak dijawab service worker, jadi hanya berhasil bila benar-benar tersambung.
    await fetch("/manifest.webmanifest", { method: "HEAD", cache: "no-store" });
  } catch {
    return;
  }
  // Pengguna bisa sudah pindah halaman atau mulai mengisi selama menunggu jawaban.
  if (!adaHalamanOffline() || halamanOfflineTerisi()) return;
  if (location.pathname === "/offline") location.replace("/");
  else location.reload();
}

type Aksi = "teks" | "foto" | "manual" | "pekerjaan" | "pembayaran" | "pakai_stok" | "garansi" | "stok" | "lain";
const AKSI: { id: Aksi; label: string; ikon: NamaIkon }[] = [
  { id: "teks", label: "Ketik catatan", ikon: "pensil" },
  { id: "foto", label: "Foto struk", ikon: "kamera" },
  { id: "manual", label: "Isi manual", ikon: "struk" },
  { id: "pekerjaan", label: "Pekerjaan baru", ikon: "kunci" },
  { id: "pembayaran", label: "Pembayaran", ikon: "dompet" },
  { id: "pakai_stok", label: "Pakai stok", ikon: "kotak" },
  { id: "garansi", label: "Klaim garansi", ikon: "garansi" },
  { id: "stok", label: "Tambah stok", ikon: "plus" },
  { id: "lain", label: "Toko & kategori", ikon: "daftar" },
];

/** Semua aksi yang menambah data, untuk halaman offline; hanya tampil bila akun di HP ini diketahui. */
export function CatatOffline() {
  const { akun, pilihan } = useCatatanTertunda();
  const [aksi, setAksi] = useState<Aksi>("teks");
  // Form yang pernah dibuka tetap terpasang, supaya isiannya tidak hilang saat berganti pilihan.
  const [dibuka, setDibuka] = useState<Aksi[]>(["teks"]);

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

  const kerja = pilihan.pekerjaan;
  const isi: Record<Aksi, React.ReactNode> = {
    teks: <KetikCatatan />,
    foto: <FotoStruk pekerjaan={[]} offline />,
    manual: (
      <CatatCepat
        pekerjaan={kerja.filter((j) => (STATUS_AKTIF as readonly StatusPekerjaan[]).includes(j.status))}
        kustomKeluar={pilihan.keluar}
        kustomMasuk={pilihan.masuk}
        offline
      />
    ),
    pekerjaan: <FormPekerjaanBaru offline />,
    pembayaran: (
      <UntukPekerjaan pekerjaan={kerja.filter((j) => j.status !== "dibayar" && j.sisa > 0)} kosong="Belum ada pekerjaan yang punya sisa tagihan." berSisa>
        {(j, selesai) => <FormPembayaran key={j.id} jobId={j.id} sisa={j.sisa} onTersimpan={selesai} />}
      </UntukPekerjaan>
    ),
    pakai_stok: pilihan.stok.length ? (
      <UntukPekerjaan pekerjaan={kerja.filter((j) => j.status !== "dibayar")} kosong="Belum ada pekerjaan yang masih berjalan.">
        {(j, selesai) => <FormPakaiStok key={j.id} jobId={j.id} stok={pilihan.stok} onTersimpan={selesai} />}
      </UntukPekerjaan>
    ) : (
      <p className="kartu text-sm text-slate-600">Belum ada stok yang tersimpan di HP ini.</p>
    ),
    garansi: (
      <UntukPekerjaan pekerjaan={kerja.filter((j) => j.status === "selesai" || j.status === "dibayar")} kosong="Belum ada pekerjaan selesai yang masih bergaransi.">
        {(j, selesai) => <FormGaransi key={j.id} jobId={j.id} onTersimpan={selesai} />}
      </UntukPekerjaan>
    ),
    stok: <div className="kartu"><FormStok /></div>,
    lain: (
      <div className="kartu space-y-3">
        <FormToko kategori={[...new Set([...KATEGORI_KELUAR, ...pilihan.keluar])]} />
        <FormKategori />
      </div>
    ),
  };

  return (
    <div className="space-y-4">
      <p className="text-center text-sm text-slate-600">Kamu tetap bisa mencatat. Datamu disimpan di HP ini dan dikirim otomatis saat online.</p>
      <div role="group" aria-label="Mau catat apa?" className="grid grid-cols-3 gap-1 rounded-2xl bg-white p-1 shadow-sm ring-1 ring-brand/10">
        {AKSI.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={aksi === a.id}
            onClick={() => {
              setAksi(a.id);
              setDibuka((d) => (d.includes(a.id) ? d : [...d, a.id]));
            }}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-xs font-semibold transition ${aksi === a.id ? "pola-gelap text-white shadow-md" : "text-slate-600 hover:bg-latar"}`}
          >
            <Ikon nama={a.ikon} className={`h-5 w-5 ${aksi === a.id ? "text-kuning" : ""}`} />
            {a.label}
          </button>
        ))}
      </div>
      {dibuka.map((a) => (
        <div key={a} hidden={aksi !== a}>
          {isi[a]}
        </div>
      ))}
      <DaftarCatatan />
    </div>
  );
}

function KetikCatatan() {
  const [teks, setTeks] = useState("");
  const [gagal, setGagal] = useState(false);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    try {
      await simpanCatatan({ id: crypto.randomUUID(), jenis: "teks", teks: teks.trim(), dibuat: new Date().toISOString() });
    } catch {
      setGagal(true);
      return;
    }
    setGagal(false);
    setTeks("");
  }

  return (
    <form ref={catatAwal} onSubmit={(e) => void simpan(e)} className="kartu space-y-3">
      <label htmlFor="teks-offline" className="label">
        Ceritakan belanjaanmu
      </label>
      <p className="-mt-1 text-xs text-slate-600">Sebut barang, harga, dan untuk pekerjaan siapa.</p>
      <textarea
        id="teks-offline"
        name="teks"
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
  );
}

type OpsiKerja = PilihanHp["pekerjaan"][number];

/** Memilih pekerjaan dulu, lalu menampilkan form yang sama dengan halaman detailnya. */
function UntukPekerjaan({
  pekerjaan,
  kosong,
  berSisa = false,
  children,
}: {
  pekerjaan: OpsiKerja[];
  kosong: string;
  berSisa?: boolean;
  children: (j: OpsiKerja, selesai: (h: NonNullable<HasilKirim>) => void) => React.ReactNode;
}) {
  const [dipilih, setDipilih] = useState("");
  const [pesan, setPesan] = useState("");
  const selesai = useCallback((h: NonNullable<HasilKirim>) => {
    setPesan(h.pesan);
    setDipilih("");
  }, []);
  const job = pekerjaan.find((j) => j.id === dipilih);
  return (
    <div className="kartu space-y-3">
      {pekerjaan.length > 0 ? (
        <label className="block">
          <span className="label">Untuk pekerjaan</span>
          <select
            className="input"
            value={job?.id ?? ""}
            onChange={(e) => {
              setDipilih(e.target.value);
              setPesan("");
            }}
          >
            <option value="">Pilih pekerjaan</option>
            {pekerjaan.map((j) => (
              <option key={j.id} value={j.id}>
                {j.nama}
                {berSisa && ` · sisa ${rupiah(j.sisa)}`}
              </option>
            ))}
          </select>
        </label>
      ) : (
        !pesan && <p className="text-sm text-slate-600">{kosong}</p>
      )}
      {job && children(job, selesai)}
      {pesan && (
        <p role="status" className="text-sm font-medium text-emerald-700">
          {pesan}
        </p>
      )}
    </div>
  );
}
