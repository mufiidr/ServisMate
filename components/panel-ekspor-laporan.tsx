"use client";

import { useState } from "react";
import { Ikon } from "@/components/ikon";
import type { Job, Transaksi } from "@/lib/data";
import { sisaTagihan } from "@/lib/domain/pekerjaan";
import { diambilPribadi, labelKategori, pengeluaranUsaha, rupiah, tanggalId } from "@/lib/domain/uang";

type Props = {
  transaksi: Transaksi[];
  semuaTransaksi?: Transaksi[];
  jobs: Job[];
  hariIni: string;
};

function escapeCsv(val: string | number | null | undefined): string {
  const s = String(val ?? "");
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function PanelEksporLaporan({ transaksi, semuaTransaksi, jobs, hariIni }: Props) {
  const [bukaLaporan, setBukaLaporan] = useState(false);
  const [tersalin, setTersalin] = useState(false);
  const [narasi, setNarasi] = useState<string | null>(null);
  const [memuatAi, setMemuatAi] = useState(false);
  const [galatAi, setGalatAi] = useState<string | null>(null);

  const bulanIni = hariIni.slice(0, 7);
  const labelBulan = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${bulanIni}-01T00:00:00Z`),
  );

  const sumberLaporan = semuaTransaksi ?? transaksi;
  const txFinal = sumberLaporan.filter((t) => !t.menunggu_konfirmasi);
  const txBulan = txFinal.filter((t) => t.tanggal.startsWith(bulanIni));

  const pemasukanBulan = txBulan.filter((t) => t.tipe === "masuk").reduce((n, t) => n + t.total, 0);
  // Ambil Pribadi bukan biaya usaha: laba hanya dikurangi pengeluaran usaha (spec uang-pribadi).
  const pengeluaranBulan = pengeluaranUsaha(txBulan);
  const pribadiBulan = diambilPribadi(txBulan);
  const labaBulan = pemasukanBulan - pengeluaranBulan;

  const totalPemasukan = txFinal.filter((t) => t.tipe === "masuk").reduce((n, t) => n + t.total, 0);
  // Arus kas mencakup semua uang keluar, termasuk yang diambil pribadi.
  const totalPengeluaran = txFinal.filter((t) => t.tipe === "keluar").reduce((n, t) => n + t.total, 0);
  const totalPengeluaranUsaha = pengeluaranUsaha(txFinal);
  const totalPribadi = diambilPribadi(txFinal);
  const piutangBerjalan = jobs.filter((j) => j.status === "selesai").reduce((n, j) => n + Math.max(sisaTagihan(j, sumberLaporan), 0), 0);
  const pekerjaanSelesai = jobs.filter((j) => j.status === "selesai" || j.status === "dibayar").length;

  function unduhCsv() {
    const header = ["Tanggal", "Tipe", "Kategori", "Toko / Sumber", "Rincian Barang", "Pekerjaan", "Nominal (Rp)", "Status"];
    const rows = transaksi.map((t) => [
      t.tanggal,
      t.tipe === "masuk" ? "Pemasukan" : "Pengeluaran",
      labelKategori(t.kategori),
      t.toko ?? "-",
      t.transaction_items.map((i) => `${i.qty}x ${i.nama_item}`).join("; ") || "-",
      t.jobs ? `Servis ${t.jobs.perangkat} ${t.jobs.pelanggan}` : "-",
      t.tipe === "masuk" ? t.total : -t.total,
      t.menunggu_konfirmasi ? "Menunggu Konfirmasi" : t.status === "perlu_dicek" ? "Perlu Dicek" : "Sudah Benar",
    ]);

    const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(escapeCsv).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `servismate-riwayat-${hariIni}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function teksRingkasanKur(): string {
    return [
      `LAPORAN ARUS KAS USAHA SERVIS ELEKTRONIK`,
      `Periode: ${labelBulan} (dicetak ${tanggalId(hariIni)})`,
      `- Pemasukan Bulan Ini: ${rupiah(pemasukanBulan)}`,
      `- Pengeluaran Usaha Bulan Ini: ${rupiah(pengeluaranBulan)}`,
      `- Estimasi Laba Usaha Bulan Ini: ${rupiah(labaBulan)}`,
      pribadiBulan > 0 ? `- Diambil Pribadi Bulan Ini: ${rupiah(pribadiBulan)}` : "",
      `- Pekerjaan Selesai/Dibayar: ${pekerjaanSelesai} pekerjaan`,
      `- Piutang Pelanggan Berjalan: ${rupiah(piutangBerjalan)}`,
      `- Total Arus Kas Tercatat: +${rupiah(totalPemasukan)} / -${rupiah(totalPengeluaran)}`,
      narasi ? `\nRingkasan Pengajuan Modal:\n${narasi}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  }

  async function salinLaporan() {
    try {
      await navigator.clipboard.writeText(teksRingkasanKur());
      setTersalin(true);
      setTimeout(() => setTersalin(false), 2000);
    } catch {
      setTersalin(false);
    }
  }

  async function buatNarasiAi() {
    setMemuatAi(true);
    setGalatAi(null);
    try {
      const res = await fetch("/api/laporan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          periode: labelBulan,
          pemasukan: pemasukanBulan || totalPemasukan,
          pengeluaran: txBulan.length ? pengeluaranBulan : totalPengeluaranUsaha,
          pribadi: txBulan.length ? pribadiBulan : totalPribadi,
          labaBersih: txBulan.length ? labaBulan : totalPemasukan - totalPengeluaranUsaha,
          piutang: piutangBerjalan,
          pekerjaanSelesai,
          jumlahTransaksi: txFinal.length,
        }),
      });
      const data = (await res.json().catch(() => null)) as { narasi?: string; error?: string } | null;
      if (!res.ok || !data?.narasi) {
        setGalatAi(data?.error || "Gagal menyusun narasi laporan.");
        return;
      }
      setNarasi(data.narasi);
    } catch {
      setGalatAi("Tidak dapat terhubung ke server.");
    } finally {
      setMemuatAi(false);
    }
  }

  return (
    <section aria-label="Ekspor data dan laporan pengajuan modal" className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={unduhCsv}
          disabled={transaksi.length === 0}
          className="tombol-garis min-h-11 px-3 text-xs sm:text-sm"
        >
          <Ikon nama="unduh" className="h-4 w-4 shrink-0" />
          Unduh Excel/CSV
        </button>
        <button
          type="button"
          onClick={() => setBukaLaporan((v) => !v)}
          aria-expanded={bukaLaporan}
          className="tombol-garis min-h-11 px-3 text-xs sm:text-sm"
        >
          <Ikon nama="dokumen" className="h-4 w-4 shrink-0" />
          {bukaLaporan ? "Tutup Laporan KUR" : "Laporan Modal (KUR)"}
        </button>
      </div>

      {bukaLaporan && (
        <div className="kartu space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-brand">Laporan Arus Kas Bulanan</h2>
              <p className="text-xs text-slate-500">Siap dilampirkan untuk pengajuan KUR / pinjaman usaha ({labelBulan})</p>
            </div>
            <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand">
              {txBulan.length} tx bulan ini
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl bg-latar p-3 ring-1 ring-brand/10">
              <dt className="text-[11px] text-slate-500">Pemasukan bulan ini</dt>
              <dd className="angka mt-0.5 font-bold text-brand">{rupiah(pemasukanBulan)}</dd>
            </div>
            <div className="rounded-xl bg-latar p-3 ring-1 ring-brand/10">
              <dt className="text-[11px] text-slate-500">Pengeluaran usaha bulan ini</dt>
              <dd className="angka mt-0.5 font-bold text-slate-900">{rupiah(pengeluaranBulan)}</dd>
            </div>
            <div className="rounded-xl bg-latar p-3 ring-1 ring-brand/10">
              <dt className="text-[11px] text-slate-500">Estimasi laba usaha</dt>
              <dd className={`angka mt-0.5 font-bold ${labaBulan < 0 ? "text-red-700" : "text-emerald-700"}`}>
                {rupiah(labaBulan)}
              </dd>
            </div>
            <div className="rounded-xl bg-latar p-3 ring-1 ring-brand/10">
              <dt className="text-[11px] text-slate-500">Piutang pelanggan</dt>
              <dd className="angka mt-0.5 font-bold text-oranye-tua">{rupiah(piutangBerjalan)}</dd>
            </div>
            {pribadiBulan > 0 && (
              <div className="col-span-2 rounded-xl bg-latar p-3 ring-1 ring-brand/10">
                <dt className="text-[11px] text-slate-500">Diambil pribadi bulan ini (bukan biaya usaha)</dt>
                <dd className="angka mt-0.5 font-bold text-slate-900">{rupiah(pribadiBulan)}</dd>
              </div>
            )}
          </dl>

          <p className="text-xs text-slate-600">
            Total pekerjaan selesai/dibayar: <strong>{pekerjaanSelesai} pekerjaan</strong> · Total seluruh transaksi tercatat:{" "}
            <strong>{txFinal.length}</strong>.
          </p>

          {galatAi && (
            <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-800 ring-1 ring-red-200">
              {galatAi}
            </p>
          )}

          {narasi && (
            <div className="space-y-1.5 rounded-xl bg-latar p-3 text-xs leading-relaxed text-slate-700 ring-1 ring-brand/10">
              <p className="font-semibold text-brand">Ringkasan Pengajuan Modal (AI)</p>
              <p className="whitespace-pre-line">{narasi}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void buatNarasiAi()}
              disabled={memuatAi}
              className="tombol-aksen flex-1 text-xs"
            >
              <Ikon nama="agen" className="h-4 w-4" />
              {memuatAi ? "Menyusun…" : narasi ? "Susun Ulang Narasi AI" : "Buat Narasi KUR (AI)"}
            </button>
            <button type="button" onClick={() => void salinLaporan()} className="tombol-garis text-xs">
              <Ikon nama="salin" className="h-4 w-4" />
              {tersalin ? "Tersalin" : "Salin"}
            </button>
            <button type="button" onClick={() => window.print()} className="tombol-garis text-xs">
              Cetak PDF
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
