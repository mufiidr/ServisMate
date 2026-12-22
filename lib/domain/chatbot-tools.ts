import type { FunctionDeclaration } from "@google/genai";
import { z } from "zod";
import { toJson } from "../agent/skema";
import type { Job, KlaimGaransi, Pemakaian, Pertanyaan, StokSparepart, Transaksi } from "../data";
import {
  janjiAktif,
  LABEL_STATUS,
  modalStokPekerjaan,
  pengeluaranPekerjaan,
  sisaTagihan,
  sudahDibayar,
  totalTagihan,
  untungPekerjaan,
  untungServisBulan,
  type StatusPekerjaan,
  type TransaksiRingkas,
} from "./pekerjaan";
import { mingguLalu, ringkasKeuangan, STOK_MENIPIS } from "./ringkasan";
import { labelKategori, selisihHari, tambahHari } from "./uang";
import { totalUtang, utangAktif } from "./utang";

const tanggalIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "format YYYY-MM-DD");

const ArgsCariPekerjaan = z.object({
  status: z
    .enum(["semua", "aktif", "diterima", "dikerjakan", "menunggu_sparepart", "selesai", "dibayar", "batal"])
    .optional()
    .describe("Filter status pekerjaan: aktif (belum selesai diperbaiki), selesai (siap diambil), dibayar (lunas), batal, atau semua."),
  kata_kunci: z.string().optional().describe("Cari nama pelanggan, perangkat, merek/tipe, nomor seri, atau kerusakan."),
  hanya_piutang: z.boolean().optional().describe("true untuk menampilkan hanya pekerjaan selesai yang masih punya sisa tagihan."),
  urut: z
    .enum(["terbaru", "terlama", "untung_tertinggi", "untung_terendah", "piutang_terbesar", "tagihan_terbesar"])
    .optional()
    .describe("Urutan hasil daftar pekerjaan."),
  batas: z.number().int().min(1).max(30).optional().describe("Jumlah maksimal hasil (default 20, maks 30)."),
});

const ArgsCariTransaksi = z.object({
  tipe: z.enum(["semua", "masuk", "keluar"]).optional().describe("Jenis arus kas: masuk, keluar, atau semua."),
  kategori: z.string().optional().describe("Filter kategori, mis. Sparepart, Ambil Pribadi, Transport, Operasional, Ongkos Servis."),
  kata_kunci: z.string().optional().describe("Cari nama toko, nama barang/item, catatan, atau nama pelanggan/perangkat."),
  metode: z.enum(["semua", "tunai", "transfer", "qris"]).optional().describe("Metode pembayaran."),
  dari_tanggal: tanggalIso.optional().describe("Tanggal awal inklusif (YYYY-MM-DD)."),
  sampai_tanggal: tanggalIso.optional().describe("Tanggal akhir inklusif (YYYY-MM-DD)."),
  hanya_draf: z.boolean().optional().describe("true untuk menampilkan hanya draf yang menunggu konfirmasi."),
  hanya_perlu_dicek: z.boolean().optional().describe("true untuk menampilkan transaksi berstatus perlu_dicek."),
  urut: z.enum(["terbaru", "terlama", "terbesar", "terkecil"]).optional().describe("Urutan hasil transaksi."),
  batas: z.number().int().min(1).max(30).optional().describe("Jumlah maksimal hasil (default 20, maks 30)."),
});

const ArgsCekUtangToko = z.object({
  toko: z.string().optional().describe("Filter nama toko tertentu; kosongkan untuk semua toko."),
});

const ArgsCekStok = z.object({
  kata_kunci: z.string().optional().describe("Cari nama spare part di stok; kosongkan untuk melihat semua stok."),
  hanya_menipis: z.boolean().optional().describe("true untuk hanya menampilkan barang dengan qty sisa <= 2."),
  batas: z.number().int().min(1).max(50).optional().describe("Jumlah maksimal hasil (default 30, maks 50)."),
});

const ArgsRingkasanPeriode = z.object({
  periode: z
    .enum(["hari_ini", "7_hari_terakhir", "minggu_lalu", "bulan_ini", "bulan_lalu", "semua", "kustom"])
    .describe("Periode keuangan yang ingin dicek atau dibandingkan."),
  dari_tanggal: tanggalIso.optional().describe("Tanggal awal bila periode=kustom."),
  sampai_tanggal: tanggalIso.optional().describe("Tanggal akhir bila periode=kustom."),
});

const ArgsKlaimDanDraf = z.object({
  kata_kunci: z.string().optional().describe("Filter nama pelanggan, perangkat, atau keluhan garansi."),
});

const ArgsPelangganDanHarga = z.object({
  fokus: z
    .enum(["pelanggan", "harga_barang"])
    .describe("pelanggan = statistik pelanggan tersering/terbesar; harga_barang = perbandingan harga beli spare part antar toko."),
  kata_kunci: z.string().optional().describe("Nama pelanggan (jika fokus=pelanggan) atau nama barang (jika fokus=harga_barang)."),
  batas: z.number().int().min(1).max(20).optional().describe("Jumlah maksimal hasil (default 15, maks 20)."),
});

export const TOOLS_CHATBOT: FunctionDeclaration[] = [
  {
    name: "cari_pekerjaan",
    description:
      "Cari dan daftar pekerjaan servis lengkap (termasuk yang sudah selesai/siap diambil, lunas, batal, nomor HP, garansi, merek/tipe, nomor seri, kelengkapan, kondisi awal, sparepart terpakai, klaim garansi, untung tertinggi/terendah, piutang). Baca-saja.",
    parametersJsonSchema: toJson(ArgsCariPekerjaan),
  },
  {
    name: "cari_transaksi",
    description:
      "Cari dan filter riwayat transaksi masuk/keluar, belanja harian/mingguan, rincian barang/item, kategori, metode bayar (tunai/transfer/qris), draf menunggu konfirmasi, atau transaksi perlu dicek. Baca-saja.",
    parametersJsonSchema: toJson(ArgsCariTransaksi),
  },
  {
    name: "cek_utang_toko",
    description:
      "Lihat daftar utang ke toko (belanja tempo yang belum lunas) dikelompokkan per toko lengkap dengan umur hari dan rincian notanya. Baca-saja.",
    parametersJsonSchema: toJson(ArgsCekUtangToko),
  },
  {
    name: "cek_stok",
    description:
      "Cek seluruh stok spare part (termasuk yang stoknya masih aman > 2), sisa qty, harga beli, dan total nilai stok. Baca-saja.",
    parametersJsonSchema: toJson(ArgsCekStok),
  },
  {
    name: "ringkasan_periode",
    description:
      "Hitung ringkasan keuangan untuk periode tertentu (hari ini, 7 hari terakhir, minggu lalu, bulan ini, bulan lalu, seluruh waktu, atau rentang kustom), lengkap dengan tunai vs transfer/QRIS dan belanja per kategori. Baca-saja.",
    parametersJsonSchema: toJson(ArgsRingkasanPeriode),
  },
  {
    name: "cek_klaim_garansi_dan_draf",
    description:
      "Lihat daftar klaim garansi pelanggan serta isi pertanyaan/draf agen yang sedang menunggu konfirmasi teknisi. Baca-saja.",
    parametersJsonSchema: toJson(ArgsKlaimDanDraf),
  },
  {
    name: "ringkasan_pelanggan_dan_harga",
    description:
      "Lihat pelanggan yang paling sering servis/total tagihan terbesar, atau bandingkan harga beli barang/spare part di berbagai toko. Baca-saja.",
    parametersJsonSchema: toJson(ArgsPelangganDanHarga),
  },
];

export type DataChatbot = {
  jobs: Job[];
  transaksiRingkas: TransaksiRingkas[];
  transaksiDetail: Transaksi[];
  stok: StokSparepart[];
  pemakaian: Pemakaian[];
  klaimGaransi: KlaimGaransi[];
  pertanyaan: Pertanyaan[];
  hariIni: string;
};

const cocokTeks = (kata: string, ...bidang: (string | null | undefined)[]) => {
  const k = kata.trim().toLowerCase();
  if (!k) return true;
  return bidang.some((b) => (b ?? "").toLowerCase().includes(k));
};

function bulanSebelumnya(hari: string): { dari: string; sampai: string; label: string } {
  const [thn, bln] = hari.slice(0, 7).split("-").map(Number);
  const d = new Date(Date.UTC(thn, bln - 2, 1));
  const akhir = new Date(Date.UTC(thn, bln - 1, 0));
  const dari = d.toISOString().slice(0, 10);
  const sampai = akhir.toISOString().slice(0, 10);
  return { dari, sampai, label: `Bulan lalu (${dari.slice(0, 7)})` };
}

function rentangPeriode(
  periode: z.infer<typeof ArgsRingkasanPeriode>["periode"],
  hari: string,
  dariKustom?: string,
  sampaiKustom?: string,
): { dari?: string; sampai?: string; bulan?: string; label: string } {
  switch (periode) {
    case "hari_ini":
      return { dari: hari, sampai: hari, label: `Hari ini (${hari})` };
    case "7_hari_terakhir": {
      const dari = tambahHari(hari, -6);
      return { dari, sampai: hari, label: `7 hari terakhir (${dari} s.d. ${hari})` };
    }
    case "minggu_lalu": {
      const m = mingguLalu(hari);
      return { dari: m.mulai, sampai: m.akhir, label: `Minggu lalu (${m.mulai} s.d. ${m.akhir})` };
    }
    case "bulan_ini": {
      const bulan = hari.slice(0, 7);
      return { bulan, dari: `${bulan}-01`, sampai: hari, label: `Bulan ini (${bulan})` };
    }
    case "bulan_lalu":
      return bulanSebelumnya(hari);
    case "kustom":
      return {
        dari: dariKustom,
        sampai: sampaiKustom,
        label: `Rentang ${dariKustom ?? "awal"} s.d. ${sampaiKustom ?? hari}`,
      };
    case "semua":
      return { label: "Seluruh waktu" };
  }
}

/** Eksekusi satu tool baca-saja chatbot atas snapshot data pengguna. Tidak pernah mengubah data. */
export function jalankanToolChatbot(name: string, rawArgs: unknown, data: DataChatbot): Record<string, unknown> {
  const { jobs, transaksiRingkas, transaksiDetail, stok, pemakaian, klaimGaransi, pertanyaan, hariIni } = data;

  try {
    switch (name) {
      case "cari_pekerjaan": {
        const a = ArgsCariPekerjaan.parse(rawArgs ?? {});
        const statusFilter = a.status ?? "semua";
        const batas = a.batas ?? 20;

        const terpetakan = jobs.map((j) => {
          const dibayar = sudahDibayar(j.id, transaksiRingkas);
          const tagihan = totalTagihan(j);
          const sisa = sisaTagihan(j, transaksiRingkas);
          const keluarKas = pengeluaranPekerjaan(j.id, transaksiRingkas);
          const modalStok = modalStokPekerjaan(j.id, pemakaian);
          const untung = untungPekerjaan(j, transaksiRingkas, pemakaian);
          const pakaiJob = pemakaian.filter((p) => p.job_id === j.id);
          const klaimJob = klaimGaransi.filter((k) => k.job_id === j.id);
          return {
            job: j,
            tagihan,
            dibayar,
            sisa,
            keluarKas,
            modalStok,
            untung,
            pakaiJob,
            klaimJob,
          };
        });

        const cocok = terpetakan.filter((row) => {
          const st: StatusPekerjaan = row.job.status;
          if (statusFilter === "aktif" && !janjiAktif(st)) return false;
          if (statusFilter !== "semua" && statusFilter !== "aktif" && st !== statusFilter) return false;
          if (a.hanya_piutang && !(st === "selesai" && row.sisa > 0)) return false;
          if (
            a.kata_kunci &&
            !cocokTeks(
              a.kata_kunci,
              row.job.pelanggan,
              row.job.perangkat,
              row.job.merek_tipe,
              row.job.nomor_seri,
              row.job.kerusakan,
              row.job.kelengkapan,
              row.job.kondisi_awal,
            )
          ) {
            return false;
          }
          return true;
        });

        const urut = a.urut ?? "terbaru";
        cocok.sort((x, y) => {
          switch (urut) {
            case "terlama":
              return x.job.tanggal_masuk.localeCompare(y.job.tanggal_masuk);
            case "untung_tertinggi":
              return y.untung - x.untung;
            case "untung_terendah":
              return x.untung - y.untung;
            case "piutang_terbesar":
              return y.sisa - x.sisa;
            case "tagihan_terbesar":
              return y.tagihan - x.tagihan;
            case "terbaru":
            default: {
              const tx = y.job.tanggal_selesai ?? y.job.tanggal_masuk;
              const ty = x.job.tanggal_selesai ?? x.job.tanggal_masuk;
              return tx.localeCompare(ty);
            }
          }
        });

        const daftar = cocok.slice(0, batas).map(({ job: j, tagihan, dibayar, sisa, keluarKas, modalStok, untung, pakaiJob, klaimJob }) => ({
          pelanggan: j.pelanggan,
          no_hp: j.no_hp,
          perangkat: j.perangkat,
          merek_tipe: j.merek_tipe,
          nomor_seri: j.nomor_seri,
          kerusakan: j.kerusakan,
          kelengkapan: j.kelengkapan,
          kondisi_awal: j.kondisi_awal,
          status: LABEL_STATUS[j.status],
          status_kode: j.status,
          tanggal_masuk: j.tanggal_masuk,
          jadwal_pengambilan: j.janji_selesai ?? null,
          tanggal_selesai: j.tanggal_selesai,
          garansi_hingga: j.garansi_hingga ?? null,
          tarif_jasa: j.tarif_jasa,
          harga_sparepart: j.harga_sparepart,
          tagihan,
          sudah_dibayar: dibayar,
          sisa_tagihan: Math.max(sisa, 0),
          pengeluaran_kas: keluarKas,
          modal_stok: modalStok,
          untung,
          sparepart_dipakai: pakaiJob.map((p) => `${p.nama_item} x${p.qty}`),
          jumlah_klaim_garansi: klaimJob.length,
        }));

        const rataTarif =
          cocok.length > 0 ? Math.round(cocok.reduce((n, r) => n + r.tagihan, 0) / cocok.length) : 0;

        return {
          total_cocok: cocok.length,
          ditampilkan: daftar.length,
          rata_rata_tagihan: rataTarif,
          daftar,
        };
      }

      case "cari_transaksi": {
        const a = ArgsCariTransaksi.parse(rawArgs ?? {});
        const tipe = a.tipe ?? "semua";
        const metode = a.metode ?? "semua";
        const batas = a.batas ?? 20;

        const cocok = transaksiDetail.filter((t) => {
          if (tipe !== "semua" && t.tipe !== tipe) return false;
          if (a.kategori && !cocokTeks(a.kategori, t.kategori, labelKategori(t.kategori))) return false;
          if (metode !== "semua" && (t.metode ?? "tunai") !== metode) return false;
          if (a.dari_tanggal && t.tanggal < a.dari_tanggal) return false;
          if (a.sampai_tanggal && t.tanggal > a.sampai_tanggal) return false;
          if (a.hanya_draf && !t.menunggu_konfirmasi) return false;
          if (a.hanya_perlu_dicek && t.status !== "perlu_dicek") return false;
          if (
            a.kata_kunci &&
            !cocokTeks(
              a.kata_kunci,
              t.toko,
              t.catatan,
              t.kategori,
              labelKategori(t.kategori),
              t.jobs?.pelanggan,
              t.jobs?.perangkat,
              ...t.transaction_items.map((i) => i.nama_item),
            )
          ) {
            return false;
          }
          return true;
        });

        const urut = a.urut ?? "terbaru";
        cocok.sort((x, y) => {
          switch (urut) {
            case "terlama":
              return x.tanggal.localeCompare(y.tanggal);
            case "terbesar":
              return y.total - x.total;
            case "terkecil":
              return x.total - y.total;
            case "terbaru":
            default:
              return y.tanggal.localeCompare(x.tanggal);
          }
        });

        const totalNominal = cocok.filter((t) => !t.menunggu_konfirmasi).reduce((n, t) => n + t.total, 0);

        return {
          total_cocok: cocok.length,
          total_nominal_final: totalNominal,
          ditampilkan: Math.min(cocok.length, batas),
          ...(transaksiDetail.length >= 500
            ? { catatan: "Detail transaksi yang dapat dicari dibatasi 500 transaksi terbaru." }
            : {}),
          daftar: cocok.slice(0, batas).map((t) => ({
            tanggal: t.tanggal,
            tipe: t.tipe,
            toko: t.toko,
            kategori: t.kategori,
            total: t.total,
            metode: t.metode ?? "tunai",
            tempo: Boolean(t.tempo),
            tempo_lunas: t.tempo_lunas ?? null,
            status: t.status,
            menunggu_konfirmasi: t.menunggu_konfirmasi,
            pekerjaan: t.jobs ? `${t.jobs.perangkat} - ${t.jobs.pelanggan}` : null,
            catatan: t.catatan,
            items: t.transaction_items.map((i) => ({
              nama: i.nama_item,
              qty: i.qty,
              harga: i.harga,
              subtotal: i.subtotal,
            })),
          })),
        };
      }

      case "cek_utang_toko": {
        const a = ArgsCekUtangToko.parse(rawArgs ?? {});
        const aktif = transaksiDetail.filter(
          (t) => utangAktif(t) && (!a.toko || cocokTeks(a.toko, t.toko ?? "toko tanpa nama")),
        );
        const grup = new Map<string, { toko: string; jumlah_nota: number; total: number; tertua: string }>();
        for (const t of aktif) {
          const nama = t.toko?.trim() || "toko tanpa nama";
          const kunci = nama.toLowerCase();
          const prev = grup.get(kunci);
          if (!prev) grup.set(kunci, { toko: nama, jumlah_nota: 1, total: t.total, tertua: t.tanggal });
          else {
            prev.jumlah_nota += 1;
            prev.total += t.total;
            if (t.tanggal < prev.tertua) Object.assign(prev, { tertua: t.tanggal, toko: nama });
          }
        }
        const perToko = [...grup.values()]
          .map((g) => ({ ...g, umur_hari_tertua: selisihHari(g.tertua, hariIni) }))
          .sort((x, y) => y.umur_hari_tertua - x.umur_hari_tertua);

        return {
          total_utang_semua_toko: totalUtang(transaksiRingkas),
          total_utang_filter: aktif.reduce((n, t) => n + t.total, 0),
          per_toko: perToko,
          rincian: [...aktif]
            .sort((x, y) => x.tanggal.localeCompare(y.tanggal))
            .slice(0, 30)
            .map((t) => ({
              tanggal: t.tanggal,
              umur_hari: selisihHari(t.tanggal, hariIni),
              toko: t.toko?.trim() || "toko tanpa nama",
              total: t.total,
              kategori: t.kategori,
              items: t.transaction_items.map((i) => `${i.nama_item} x${i.qty}`),
            })),
        };
      }

      case "cek_stok": {
        const a = ArgsCekStok.parse(rawArgs ?? {});
        const batas = a.batas ?? 30;
        const cocok = stok
          .filter((s) => (!a.hanya_menipis || s.qty_sisa <= STOK_MENIPIS) && (!a.kata_kunci || cocokTeks(a.kata_kunci, s.nama_item)))
          .sort((x, y) => x.qty_sisa - y.qty_sisa);

        const totalNilai = stok.reduce((n, s) => n + s.qty_sisa * s.harga_beli, 0);
        return {
          total_jenis_stok: stok.length,
          total_nilai_stok: totalNilai,
          total_cocok: cocok.length,
          ditampilkan: Math.min(cocok.length, batas),
          daftar: cocok.slice(0, batas).map((s) => ({
            nama_item: s.nama_item,
            qty_sisa: s.qty_sisa,
            harga_beli: s.harga_beli,
            nilai_stok: s.qty_sisa * s.harga_beli,
            status_stok: s.qty_sisa <= STOK_MENIPIS ? "menipis" : "aman",
          })),
        };
      }

      case "ringkasan_periode": {
        const a = ArgsRingkasanPeriode.parse(rawArgs ?? {});
        const r = rentangPeriode(a.periode, hariIni, a.dari_tanggal, a.sampai_tanggal);
        const keuangan = ringkasKeuangan({
          jobs,
          transaksi: transaksiRingkas,
          pemakaian,
          bulan: a.periode === "bulan_ini" ? r.bulan : undefined,
          rentang: a.periode !== "bulan_ini" && r.dari && r.sampai ? { dari: r.dari, sampai: r.sampai } : undefined,
        });

        const sumberKas = transaksiDetail.filter((t) => {
          if (t.menunggu_konfirmasi) return false;
          if (a.periode === "bulan_ini" && r.bulan) return t.tanggal.startsWith(r.bulan);
          if (r.dari && t.tanggal < r.dari) return false;
          if (r.sampai && t.tanggal > r.sampai) return false;
          return true;
        });

        const metode = {
          tunai_masuk: 0,
          tunai_keluar: 0,
          tunai_bersih: 0,
          transfer_qris_masuk: 0,
          transfer_qris_keluar: 0,
          transfer_qris_bersih: 0,
        };
        const belanjaKategori: Record<string, number> = {};
        const pemasukanKategori: Record<string, number> = {};

        for (const t of sumberKas) {
          if (t.tipe === "keluar") belanjaKategori[t.kategori] = (belanjaKategori[t.kategori] ?? 0) + t.total;
          else pemasukanKategori[t.kategori] = (pemasukanKategori[t.kategori] ?? 0) + t.total;

          if (t.tempo && !t.tempo_lunas) continue;
          const isTunai = (t.metode ?? "tunai") === "tunai";
          if (t.tipe === "masuk") {
            if (isTunai) metode.tunai_masuk += t.total;
            else metode.transfer_qris_masuk += t.total;
          } else {
            if (isTunai) metode.tunai_keluar += t.total;
            else metode.transfer_qris_keluar += t.total;
          }
        }
        metode.tunai_bersih = metode.tunai_masuk - metode.tunai_keluar;
        metode.transfer_qris_bersih = metode.transfer_qris_masuk - metode.transfer_qris_keluar;

        return {
          label: r.label,
          dari: r.dari ?? null,
          sampai: r.sampai ?? null,
          // untungPekerjaan selalu seluruh waktu, jadi tidak dikirim di bawah label sebuah periode.
          keuangan: a.periode === "semua" ? keuangan : { ...keuangan, untungPekerjaan: undefined },
          ...(a.periode === "bulan_ini" && r.bulan ? { untung_servis_bulan_ini: untungServisBulan(jobs, transaksiRingkas, pemakaian, r.bulan) } : {}),
          metode_pembayaran: metode,
          belanja_per_kategori: belanjaKategori,
          pemasukan_per_kategori: pemasukanKategori,
        };
      }

      case "cek_klaim_garansi_dan_draf": {
        const a = ArgsKlaimDanDraf.parse(rawArgs ?? {});
        const petaJob = new Map(jobs.map((j) => [j.id, j]));
        const daftarKlaim = klaimGaransi
          .map((k) => {
            const j = petaJob.get(k.job_id);
            return {
              tanggal: k.tanggal,
              pelanggan: j?.pelanggan ?? "-",
              perangkat: j?.perangkat ?? "-",
              garansi_hingga: j?.garansi_hingga ?? null,
              keluhan: k.keluhan,
              biaya_tambahan: k.biaya_tambahan,
            };
          })
          .filter((k) => !a.kata_kunci || cocokTeks(a.kata_kunci, k.pelanggan, k.perangkat, k.keluhan));

        const daftarTanya = pertanyaan.map((q) => ({
          jenis: q.jenis,
          pertanyaan: q.pertanyaan,
          alasan: q.alasan,
          toko: q.transactions?.toko ?? null,
          total: q.transactions?.total ?? null,
          kategori: q.transactions?.kategori ?? null,
        }));

        return {
          jumlah_klaim_garansi: daftarKlaim.length,
          klaim_garansi: daftarKlaim.slice(0, 20),
          jumlah_pertanyaan_menunggu: daftarTanya.length,
          pertanyaan_agen_menunggu: daftarTanya.slice(0, 20),
        };
      }

      case "ringkasan_pelanggan_dan_harga": {
        const a = ArgsPelangganDanHarga.parse(rawArgs ?? {});
        const batas = a.batas ?? 15;

        if (a.fokus === "pelanggan") {
          const grup = new Map<
            string,
            {
              pelanggan: string;
              no_hp: string | null;
              jumlah_servis: number;
              total_tagihan: number;
              perangkat_terakhir: string;
              tanggal_terakhir: string;
            }
          >();
          for (const j of jobs) {
            if (a.kata_kunci && !cocokTeks(a.kata_kunci, j.pelanggan, j.perangkat)) continue;
            const kunci = j.pelanggan.trim().toLowerCase();
            const tagihan = totalTagihan(j);
            const prev = grup.get(kunci);
            if (!prev) {
              grup.set(kunci, {
                pelanggan: j.pelanggan,
                no_hp: j.no_hp,
                jumlah_servis: 1,
                total_tagihan: tagihan,
                perangkat_terakhir: j.perangkat,
                tanggal_terakhir: j.tanggal_masuk,
              });
            } else {
              prev.jumlah_servis += 1;
              prev.total_tagihan += tagihan;
              if (!prev.no_hp && j.no_hp) prev.no_hp = j.no_hp;
              if (j.tanggal_masuk >= prev.tanggal_terakhir) {
                prev.tanggal_terakhir = j.tanggal_masuk;
                prev.perangkat_terakhir = j.perangkat;
              }
            }
          }
          const daftar = [...grup.values()].sort(
            (x, y) => y.jumlah_servis - x.jumlah_servis || y.total_tagihan - x.total_tagihan,
          );
          return {
            total_pelanggan: daftar.length,
            daftar: daftar.slice(0, batas),
          };
        }

        const riwayatHarga: { nama_item: string; toko: string; harga: number; qty: number; tanggal: string }[] = [];
        for (const t of transaksiDetail) {
          if (t.tipe !== "keluar" || t.menunggu_konfirmasi) continue;
          const toko = t.toko?.trim() || "toko tanpa nama";
          for (const item of t.transaction_items) {
            if (a.kata_kunci && !cocokTeks(a.kata_kunci, item.nama_item, toko)) continue;
            if (item.harga <= 0) continue;
            riwayatHarga.push({
              nama_item: item.nama_item,
              toko,
              harga: item.harga,
              qty: item.qty,
              tanggal: t.tanggal,
            });
          }
        }
        riwayatHarga.sort((x, y) => x.harga - y.harga);
        return {
          total_cocok: riwayatHarga.length,
          termurah: riwayatHarga[0] ?? null,
          daftar: riwayatHarga.slice(0, batas),
        };
      }

      default:
        return { error: `Tool ${name} tidak dikenal.` };
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}
