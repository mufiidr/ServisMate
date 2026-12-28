"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Ikon, type NamaIkon } from "@/components/ikon";
import { DaftarCatatan } from "@/components/catatan-tertunda";
import { adaHalamanOffline } from "@/components/halaman-offline";
import { KartuPertanyaan, type DataPertanyaan, type OpsiPekerjaan } from "@/components/kartu-pertanyaan";
import { CentangTempo } from "@/components/aksi-transaksi";
import { PilihMetode } from "@/components/panel-pembayaran";
import { useTambah } from "@/components/pakai-tambah";
import { akunTerakhir, antrekan, hapusCatatan, kirimCatatan, type Catatan, type CatatanBaru } from "@/lib/antrean";
import { kompresGambar } from "@/lib/foto";
import { hariIni, KATEGORI_KELUAR, KATEGORI_MASUK, KATEGORI_PRIBADI, labelKategori, rupiah, TEMPAT_BELANJA } from "@/lib/domain/uang";

type Tab = "foto" | "chat" | "cepat";
const TABS: { id: Tab; label: string; ikon: NamaIkon }[] = [
  { id: "foto", label: "Foto Struk", ikon: "kamera" },
  { id: "chat", label: "Ketik/Suara", ikon: "mikrofon" },
  { id: "cepat", label: "Isi Manual", ikon: "pensil" },
];

type Respons = { ok: true; hasil: { pesan: string }; pertanyaan: DataPertanyaan | null } | { ok: false; kode: string; pesan: string };

export function PanelCatat({
  tabAwal,
  pekerjaan,
  kustomKeluar = [],
  kustomMasuk = [],
}: {
  tabAwal: Tab;
  pekerjaan: OpsiPekerjaan[];
  kustomKeluar?: string[];
  kustomMasuk?: string[];
}) {
  const [tab, setTab] = useState<Tab>(tabAwal);
  // Di sini, bukan di ChatSuara: berganti tab selama mengirim tidak boleh membuka jalan untuk mengirim dua kali.
  const [isian, setIsian] = useState<IsianChat>({ teks: "" });
  const agenChat = useAgen();

  function perbaiki({ id, teks = "", dibuat }: Catatan) {
    // Catatan tetap di HP sampai penggantinya terkirim atau tersimpan.
    setIsian({ id, teks, dibuat });
    setTab("chat");
  }

  return (
    <div data-daftar-catatan className="space-y-4">
      <div role="tablist" aria-label="Cara mencatat" className="grid grid-cols-3 gap-1 rounded-2xl bg-white p-1 shadow-sm ring-1 ring-brand/10 lg:max-w-lg">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-semibold transition lg:min-h-11 lg:flex-row lg:gap-2 lg:text-sm ${tab === t.id ? "pola-gelap text-white shadow-md" : "text-slate-600 hover:bg-latar"}`}
          >
            <Ikon nama={t.ikon} className={`h-5 w-5 ${tab === t.id ? "text-kuning" : ""}`} />
            {t.label}
          </button>
        ))}
      </div>
      <DaftarCatatan onPerbaiki={perbaiki} kotakTerisi={!!isian.teks.trim() || !!agenChat.status} />
      <div role="tabpanel">
        {tab === "foto" && <FotoStruk pekerjaan={pekerjaan} />}
        {tab === "chat" && <ChatSuara agen={agenChat} pekerjaan={pekerjaan} isian={isian} setIsian={setIsian} />}
        {tab === "cepat" && <CatatCepat pekerjaan={pekerjaan} kustomKeluar={kustomKeluar} kustomMasuk={kustomMasuk} />}
      </div>
    </div>
  );
}

/** `id` dan `dibuat` hanya terisi untuk catatan offline yang sedang diperbaiki. */
type IsianChat = { teks: string; id?: string; dibuat?: string };

/** Memanggil agen dan menampilkan hasil/pertanyaannya. */
function useAgen() {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  const [hasil, setHasil] = useState<Respons | null>(null);

  /** Tempat catatan berakhir, atau null bila gagal dan isiannya harus dipertahankan. */
  async function kirim(c: CatatanBaru): Promise<"server" | "hp" | null> {
    setStatus("Asisten sedang bekerja…");
    setHasil(null);
    try {
      // Halaman offline bisa dimuat ulang kapan saja, jadi datanya selalu lewat antrean.
      if (adaHalamanOffline()) throw new TypeError("offline");
      const res = await kirimCatatan({ ...c, pemilik: akunTerakhir() });
      setHasil((await res.json()) as Respons);
      // Saat gagal, refresh bisa mengganti pesan dan isian dengan layar masuk atau layar gangguan.
      if (res.ok) router.refresh();
      return res.ok ? "server" : null;
    } catch (e) {
      const { ok, pesan } = await antrekan(c, e);
      setHasil(ok ? { ok, hasil: { pesan }, pertanyaan: null } : { ok, kode: "PENYIMPANAN", pesan });
      return ok ? "hp" : null;
    } finally {
      setStatus(null);
    }
  }
  return { status, setStatus, hasil, setHasil, kirim };
}

function HasilAgen({ hasil, pekerjaan }: { hasil: Respons | null; pekerjaan: OpsiPekerjaan[] }) {
  if (!hasil) return null;
  if (!hasil.ok)
    return (
      <p role="alert" className="kartu flex items-start gap-3 text-sm text-red-800 ring-red-200">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-red-50 text-red-700">
          <Ikon nama="peringatan" className="h-5 w-5" />
        </span>
        <span className="pt-2">{hasil.pesan}</span>
      </p>
    );
  if (hasil.pertanyaan) return <KartuPertanyaan q={hasil.pertanyaan} pekerjaan={pekerjaan} />;
  return (
    <p role="status" className="kartu flex items-start gap-3 text-sm font-medium text-slate-800">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand text-kuning">
        <Ikon nama="cek" className="h-5 w-5" tebal={2.6} />
      </span>
      <span className="pt-2">{hasil.hasil.pesan}</span>
    </p>
  );
}

/** `offline`: dipakai di halaman offline, tanpa struk contoh dan daftar pekerjaan. */
export function FotoStruk({ pekerjaan, offline = false }: { pekerjaan: OpsiPekerjaan[]; offline?: boolean }) {
  const { status, setStatus, hasil, setHasil, kirim } = useAgen();
  const kamera = useRef<HTMLInputElement>(null);
  const galeri = useRef<HTMLInputElement>(null);

  async function proses(sumber: Blob | Promise<Blob>) {
    setHasil(null);
    setStatus("Mengecilkan foto…");
    let foto: Blob;
    try {
      foto = await kompresGambar(await sumber);
    } catch {
      setStatus(null);
      setHasil({ ok: false, kode: "FOTO", pesan: "Foto ini tidak bisa dibuka. Coba foto lain." });
      return;
    }
    await kirim({ id: crypto.randomUUID(), jenis: "struk", foto, dibuat: new Date().toISOString() });
  }

  const pilih = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) void proses(f);
  };

  return (
    <div aria-busy={!!status} className={offline ? "space-y-3" : "grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6"}>
      <div className="kartu space-y-3 lg:col-span-7">
        <button
          type="button"
          disabled={!!status}
          onClick={() => kamera.current?.click()}
          className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-brand/25 bg-latar px-4 py-7 text-center transition hover:border-brand/50 disabled:opacity-50 lg:py-10"
        >
          <span className="pola-gelap grid h-14 w-14 place-items-center rounded-2xl text-kuning shadow-md">
            <Ikon nama="kamera" className="h-7 w-7" />
          </span>
          <span className="font-display text-lg font-bold text-brand">Ambil Foto Struk</span>
          <span className="max-w-sm text-sm text-slate-600">Asisten membaca, mencocokkan ke pekerjaan, lalu menyimpan atau bertanya dulu.</span>
        </button>
        <input ref={kamera} type="file" accept="image/*" capture="environment" className="hidden" onChange={pilih} aria-label="Ambil foto struk" />
        <input ref={galeri} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pilih} aria-label="Pilih foto dari galeri" />
        <div className={offline ? "grid" : "grid grid-cols-2 gap-2"}>
          <button type="button" className="tombol-garis text-sm" disabled={!!status} onClick={() => galeri.current?.click()}>
            <Ikon nama="gambar" /> Dari Galeri
          </button>
          {!offline && (
            <button
              type="button"
              className="tombol-garis text-sm"
              disabled={!!status}
              onClick={() => void proses(fetch("/contoh/struk-toko-jaya.svg").then((r) => r.blob()))}
            >
              <Ikon nama="struk" /> Struk Contoh
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3 lg:col-span-5">
        {status && <Proses teks={status} />}
        <HasilAgen hasil={hasil} pekerjaan={pekerjaan} />
        {!offline && !status && !hasil && <InfoPekerjaanAktif pekerjaan={pekerjaan} />}
      </div>
    </div>
  );
}

type PengenalSuara = { lang: string; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };

function ChatSuara({
  agen: { status, hasil, kirim },
  pekerjaan,
  isian,
  setIsian,
}: {
  agen: ReturnType<typeof useAgen>;
  pekerjaan: OpsiPekerjaan[];
  isian: IsianChat;
  setIsian: React.Dispatch<React.SetStateAction<IsianChat>>;
}) {
  const { teks } = isian;
  const [bisaSuara, setBisaSuara] = useState(false);
  const [mendengar, setMendengar] = useState(false);
  const pengenal = useRef<PengenalSuara | null>(null);

  useEffect(() => {
    const w = window as unknown as Record<string, (new () => PengenalSuara) | undefined>;
    const Kelas = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Kelas) return;
    const r = new Kelas();
    r.lang = "id-ID";
    r.interimResults = false;
    r.onresult = (e) => setIsian((i) => ({ ...i, teks: `${i.teks} ${Array.from(e.results).map((x) => x[0].transcript).join(" ")}`.trim() }));
    r.onend = () => setMendengar(false);
    r.onerror = () => setMendengar(false);
    pengenal.current = r;
    setBisaSuara(true); // eslint-disable-line react-hooks/set-state-in-effect -- deteksi fitur browser hanya bisa di klien
  }, [setIsian]);

  async function kirimTeks() {
    const c: CatatanBaru = { id: isian.id ?? crypto.randomUUID(), teks: teks.trim(), dibuat: isian.dibuat ?? new Date().toISOString() };
    const tujuan = await kirim(c);
    if (!tujuan) return;
    if (isian.id && tujuan === "server") await hapusCatatan(isian.id).catch(() => {});
    // Teks yang diketik selama menunggu adalah catatan baru.
    setIsian((i) => ({ teks: i.teks === teks ? "" : i.teks }));
  }

  return (
    <form
      className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (teks.trim().length >= 3) void kirimTeks();
      }}
    >
      <div className="kartu space-y-3 lg:col-span-7">
        <label htmlFor="teks-chat" className="label">
          Ceritakan belanjaanmu
        </label>
        <p className="-mt-1 text-xs text-slate-500">Sebut barang, harga, dan untuk pekerjaan siapa.</p>
        <textarea
          id="teks-chat"
          value={teks}
          onChange={(e) => setIsian((i) => (e.target.value ? { ...i, teks: e.target.value } : { teks: "" }))}
          rows={4}
          maxLength={500}
          className="input py-2"
          placeholder="Tadi beli kapasitor 15 ribu buat kulkas Pak Budi"
        />
        <div className="flex gap-2">
          {bisaSuara && (
            <button
              type="button"
              aria-pressed={mendengar}
              className={mendengar ? "tombol bg-red-600 text-white" : "tombol-garis"}
              onClick={() => {
                if (mendengar) return pengenal.current?.stop();
                setMendengar(true);
                pengenal.current?.start();
              }}
            >
              <Ikon nama={mendengar ? "stop" : "mikrofon"} /> {mendengar ? "Berhenti" : "Bicara"}
            </button>
          )}
          <button className="tombol-utama flex-1" disabled={!!status || teks.trim().length < 3}>
            <Ikon nama="kirim" /> Kirim ke Asisten
          </button>
        </div>
      </div>

      <div className="space-y-3 lg:col-span-5">
        {status && <Proses teks={status} />}
        <HasilAgen hasil={hasil} pekerjaan={pekerjaan} />
        {!status && !hasil && <InfoPekerjaanAktif pekerjaan={pekerjaan} />}
      </div>
    </form>
  );
}

type PropCatatCepat = { pekerjaan: OpsiPekerjaan[]; kustomKeluar: string[]; kustomMasuk: string[]; offline?: boolean };

/** Dipasang ulang setelah tersimpan, supaya isian awalnya tercatat benar (halamanOfflineTerisi). Jenis terakhir dipertahankan. */
export function CatatCepat(props: PropCatatCepat) {
  const [awal, setAwal] = useState({ versi: 0, tipe: "keluar" as "keluar" | "masuk", pesan: "" });
  const tersimpan = useCallback((tipe: "keluar" | "masuk", pesan: string) => setAwal((a) => ({ versi: a.versi + 1, tipe, pesan })), []);
  return <FormulirManual key={awal.versi} {...props} tipeAwal={awal.tipe} pesanAwal={awal.pesan} onTersimpan={tersimpan} />;
}

function FormulirManual({
  pekerjaan,
  kustomKeluar,
  kustomMasuk,
  offline = false,
  tipeAwal,
  pesanAwal,
  onTersimpan,
}: PropCatatCepat & { tipeAwal: "keluar" | "masuk"; pesanAwal: string; onTersimpan: (tipe: "keluar" | "masuk", pesan: string) => void }) {
  const [hasil, proses, form] = useTambah("manual");
  const [tipe, setTipe] = useState(tipeAwal);
  // Kosong = hari ini, supaya tanggalnya ikut maju bila form dibiarkan terbuka lewat tengah malam.
  const [tanggal, setTanggal] = useState("");
  const [total, setTotal] = useState(0);
  const [pribadi, setPribadi] = useState(false);
  const bawaan = tipe === "keluar" ? KATEGORI_KELUAR : KATEGORI_MASUK;
  const tambahan = tipe === "keluar" ? kustomKeluar : kustomMasuk;
  const kategori = Array.from(new Set([...bawaan, ...tambahan]));

  useEffect(() => {
    if (hasil?.ok) onTersimpan(tipe, hasil.pesan);
  }, [hasil]); // eslint-disable-line react-hooks/exhaustive-deps -- sekali untuk setiap hasil

  return (
    <div className={offline ? "" : "grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6"}>
      <form {...form} className="kartu space-y-3 lg:col-span-7">
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="label">Jenis</legend>
          {(["keluar", "masuk"] as const).map((t) => (
            <label key={t} className={`tombol cursor-pointer ring-1 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand ${tipe === t ? "bg-brand text-white ring-brand" : "bg-white text-slate-700 ring-slate-300"}`}>
              <input type="radio" name="tipe" value={t} checked={tipe === t} onChange={() => { setTipe(t); setPribadi(false); }} className="sr-only" />
              <Ikon nama={t} className="h-4 w-4" /> {t === "keluar" ? "Pengeluaran" : "Pemasukan"}
            </label>
          ))}
        </fieldset>

        <div>
          <label htmlFor="total" className="label">
            Nominal
          </label>
          <p className="angka mb-2 text-3xl font-bold text-brand" aria-live="polite">{rupiah(total)}</p>
          <input id="total" name="total" type="number" inputMode="numeric" min={0} className="input" value={total || ""} onChange={(e) => setTotal(Number(e.target.value) || 0)} placeholder="0" />
          <div className="mt-2 grid grid-cols-4 gap-2">
            {[5000, 10000, 50000, 100000].map((n) => (
              <button key={n} type="button" className="tombol-garis px-0 text-sm" onClick={() => setTotal((t) => t + n)}>
                +{n / 1000}rb
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="label">Kategori</span>
            <select name="kategori" className="input" key={tipe} onChange={(e) => setPribadi(e.target.value === KATEGORI_PRIBADI)}>
              {kategori.map((k) => (
                <option key={k} value={k}>{labelKategori(k)}</option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="label">Tanggal</span>
            <input name="tanggal" type="date" className="input" value={tanggal || hariIni()} onChange={(e) => setTanggal(e.target.value)} />
          </label>
        </div>

        <PilihMetode />
        {tipe === "keluar" && <CentangTempo />}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="label">{tipe === "keluar" ? "Tempat belanja" : "Dari"}</span>
            <input name="toko" className="input" list="tempat" placeholder={tipe === "keluar" ? "Toko Spare Part" : "Nama pelanggan"} />
            <datalist id="tempat">
              {TEMPAT_BELANJA.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </label>

          {/* Ambil Pribadi tidak pernah dikaitkan ke pekerjaan (spec uang-pribadi). */}
          {pribadi ? (
            <input type="hidden" name="job_id" value="" />
          ) : (
          <label className="block">
            <span className="label">Untuk pekerjaan (opsional)</span>
            <select name="job_id" className="input" defaultValue="">
              <option value="">— tidak terkait pekerjaan —</option>
              {pekerjaan.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.nama}
                </option>
              ))}
            </select>
            {tipe === "masuk" && (
              <span className="mt-1 block text-xs text-slate-500">Pemasukan yang dikaitkan ke pekerjaan dihitung sebagai pembayaran pelanggan.</span>
            )}
          </label>
          )}
        </div>

        {(hasil || pesanAwal) && (
          <p role={hasil?.ok === false ? "alert" : "status"} className={`text-sm font-medium ${hasil?.ok === false ? "text-red-700" : "text-emerald-700"}`}>
            {hasil?.pesan ?? pesanAwal}
          </p>
        )}
        <button className="tombol-utama w-full" disabled={proses}>
          {proses ? "Menyimpan…" : <><Ikon nama="cek" /> Simpan</>}
        </button>
      </form>

      {!offline && (
        <div className="lg:col-span-5">
          <InfoPekerjaanAktif pekerjaan={pekerjaan} />
        </div>
      )}
    </div>
  );
}

function InfoPekerjaanAktif({ pekerjaan }: { pekerjaan: OpsiPekerjaan[] }) {
  return (
    <aside className="kartu hidden space-y-3 lg:block" aria-label="Daftar pekerjaan aktif">
      <div className="flex items-center gap-2.5">
        <span className="pola-gelap grid h-9 w-9 shrink-0 place-items-center rounded-xl text-kuning">
          <Ikon nama="agen" className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-display text-sm font-bold text-brand">Referensi Pekerjaan Aktif</h2>
          <p className="text-xs text-slate-500">Asisten otomatis mencocokkan belanja ke daftar ini</p>
        </div>
      </div>
      {pekerjaan.length > 0 ? (
        <ul className="divide-y divide-slate-100 rounded-xl bg-latar px-3 text-sm ring-1 ring-brand/10">
          {pekerjaan.map((j) => (
            <li key={j.id} className="flex items-center gap-2 py-2.5 text-slate-800">
              <Ikon nama="kunci" className="h-4 w-4 shrink-0 text-brand" />
              <span className="truncate font-medium">{j.nama}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl bg-latar p-3 text-xs text-slate-600 ring-1 ring-brand/10">
          Belum ada pekerjaan aktif. Transaksi tetap bisa dicatat sebagai stok spare part atau operasional umum.
        </p>
      )}
    </aside>
  );
}

function Proses({ teks }: { teks: string }) {
  return (
    <p role="status" className="kartu flex items-center gap-3 text-sm font-medium text-brand">
      <span aria-hidden className="h-5 w-5 animate-spin rounded-full border-[2.5px] border-brand/20 border-t-oranye" />
      {teks}
    </p>
  );
}
