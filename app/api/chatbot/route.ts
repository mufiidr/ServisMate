import { ApiError, GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  kategoriKustom,
  pemakaianStok,
  pertanyaanMenunggu,
  semuaAturan,
  semuaPekerjaan,
  semuaStok,
  transaksi,
} from "@/lib/data";
import {
  hitungPeringatan,
  hitungRingkasanKeuntungan,
  pengeluaranPekerjaan,
  sisaTagihan,
  STATUS_AKTIF,
  untungPekerjaan,
} from "@/lib/domain/pekerjaan";
import { diambilPribadi, hariIni, rupiah } from "@/lib/domain/uang";
import { totalUtang } from "@/lib/domain/utang";

const PesanRiwayat = z.object({
  peran: z.enum(["pengguna", "asisten"]),
  teks: z.string().trim().min(1).max(6000),
});

const InputChatbot = z.object({
  pesan: z.string().trim().min(1).max(2000),
  halaman: z.string().trim().max(120).optional(),
  riwayat: z.array(PesanRiwayat).max(20).default([]),
});

export const maxDuration = 30;

function infoErrorGemini(error: unknown) {
  const errObj = error as { status?: number; statusCode?: number; body?: unknown; message?: unknown };
  const status = error instanceof ApiError ? error.status : (errObj?.status ?? errObj?.statusCode);
  const bodyStr = typeof errObj?.body === "string" ? errObj.body : "";
  const msgStr = error instanceof Error ? error.message : String(error ?? "");
  const detail = `${bodyStr} ${msgStr}`;

  const authError = (status === 400 || status === 403) && /API.?key|PERMISSION_DENIED/i.test(detail);
  const quotaError = status === 429 || /RESOURCE_EXHAUSTED/i.test(detail);
  const modelError = status === 404 || /NOT_FOUND/i.test(detail);

  return { status, detail, authError, quotaError, modelError };
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = InputChatbot.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Pesan tidak valid atau terlalu panjang." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Fitur AI belum aktif. Isi GEMINI_API_KEY di pengaturan Secrets terlebih dahulu." },
        { status: 501 },
      );
    }

    const { pesan, halaman, riwayat } = parsed.data;

    // Ambil seluruh konteks usaha terbaru secara aman agar kegagalan satu tabel tidak menjatuhkan chatbot.
    const [jobsRes, txRes, stokRes, aturanRes, pertanyaanRes, kustomRes] = await Promise.allSettled([
      semuaPekerjaan(),
      transaksi({ batas: 200 }),
      semuaStok(),
      semuaAturan(),
      pertanyaanMenunggu(),
      kategoriKustom(),
    ]);

    const jobs = jobsRes.status === "fulfilled" ? jobsRes.value : [];
    const tx = txRes.status === "fulfilled" ? txRes.value : [];
    const stok = stokRes.status === "fulfilled" ? stokRes.value : [];
    const aturan = aturanRes.status === "fulfilled" ? aturanRes.value : [];
    const pertanyaan = pertanyaanRes.status === "fulfilled" ? pertanyaanRes.value : [];
    const kustom = kustomRes.status === "fulfilled" ? kustomRes.value : [];

    const hari = hariIni();
    const ringkasan = hitungRingkasanKeuntungan(jobs, tx);
    const belumDibayar = jobs
      .filter((j) => j.status === "selesai")
      .reduce((n, j) => n + j.tarif_jasa, 0);
    const peringatan = hitungPeringatan(
      jobs.filter((j) => j.status !== "dibayar"),
      tx,
      hari,
    );

    const ringkasanPekerjaan = jobs.map((j) => ({
      id: j.id,
      pelanggan: j.pelanggan,
      perangkat: j.perangkat,
      kerusakan: j.kerusakan,
      status: j.status,
      tarif_jasa: j.tarif_jasa,
      pengeluaran_terkait: pengeluaranPekerjaan(j.id, tx),
      estimasi_untung: untungPekerjaan(j, tx),
      tanggal_masuk: j.tanggal_masuk,
      tanggal_selesai: j.tanggal_selesai,
      garansi_hingga: j.garansi_hingga ?? null,
    }));

<<<<<<< HEAD
    const ringkasanTransaksi = tx.slice(0, 80).map((t) => ({
      tanggal: t.tanggal,
      tipe: t.tipe,
      kategori: t.kategori,
      toko: t.toko,
      total: t.total,
      status: t.status,
      menunggu_konfirmasi: t.menunggu_konfirmasi,
      pekerjaan: t.jobs ? `${t.jobs.perangkat} (${t.jobs.pelanggan})` : null,
      items: (t.transaction_items ?? []).map((i) => `${i.qty}x ${i.nama_item} (${rupiah(i.subtotal)})`),
    }));

    const konteksUsaha = {
      tanggal_hari_ini: hari,
      halaman_aktif_pengguna: halaman ?? "/",
      ringkasan_keuangan: {
        total_pemasukan_kas: ringkasan.pemasukan,
        total_pengeluaran_kas: ringkasan.pengeluaran,
        laba_bersih_kas: ringkasan.labaKas,
        estimasi_untung_semua_pekerjaan: ringkasan.untungPekerjaan,
        piutang_belum_dibayar: belumDibayar,
        jumlah_pekerjaan: {
          dikerjakan: jobs.filter((j) => j.status === "dikerjakan").length,
          selesai_belum_dibayar: jobs.filter((j) => j.status === "selesai").length,
          dibayar: jobs.filter((j) => j.status === "dibayar").length,
        },
=======
  // Ambil seluruh konteks usaha terbaru langsung di server agar akurat dari halaman mana pun.
  const [jobs, tx, stok, aturan, pertanyaan, kustom, pakai] = await Promise.all([
    semuaPekerjaan(),
    transaksi({ batas: 200 }),
    semuaStok(),
    semuaAturan(),
    pertanyaanMenunggu(),
    kategoriKustom(),
    pemakaianStok(),
  ]);

  const hari = hariIni();
  const ringkasan = hitungRingkasanKeuntungan(jobs, tx, pakai);
  // Sama dengan beranda: piutang = sisa tagihan pekerjaan selesai (sudah dikurangi DP/cicilan).
  const belumDibayar = jobs
    .filter((j) => j.status === "selesai")
    .reduce((n, j) => n + Math.max(sisaTagihan(j, tx), 0), 0);
  const peringatan = hitungPeringatan(
    jobs.filter((j) => (STATUS_AKTIF as readonly string[]).includes(j.status)),
    tx,
    hari,
    pakai,
  );

  const ringkasanPekerjaan = jobs.map((j) => ({
    id: j.id,
    pelanggan: j.pelanggan,
    perangkat: j.perangkat,
    kerusakan: j.kerusakan,
    status: j.status,
    tarif_jasa: j.tarif_jasa,
    harga_sparepart: j.harga_sparepart,
    sisa_tagihan: sisaTagihan(j, tx),
    pengeluaran_terkait: pengeluaranPekerjaan(j.id, tx),
    estimasi_untung: untungPekerjaan(j, tx, pakai),
    tanggal_masuk: j.tanggal_masuk,
    tanggal_selesai: j.tanggal_selesai,
    garansi_hingga: j.garansi_hingga ?? null,
  }));

  const ringkasanTransaksi = tx.slice(0, 80).map((t) => ({
    tanggal: t.tanggal,
    tipe: t.tipe,
    kategori: t.kategori,
    toko: t.toko,
    total: t.total,
    status: t.status,
    menunggu_konfirmasi: t.menunggu_konfirmasi,
    pekerjaan: t.jobs ? `${t.jobs.perangkat} (${t.jobs.pelanggan})` : null,
    items: t.transaction_items.map((i) => `${i.qty}x ${i.nama_item} (${rupiah(i.subtotal)})`),
  }));

  const konteksUsaha = {
    tanggal_hari_ini: hari,
    halaman_aktif_pengguna: halaman ?? "/",
    ringkasan_keuangan: {
      total_pemasukan_kas: ringkasan.pemasukan,
      total_pengeluaran_usaha_kas: ringkasan.pengeluaran,
      diambil_pribadi: diambilPribadi(tx),
      utang_ke_toko: totalUtang(tx),
      laba_bersih_kas: ringkasan.labaKas,
      estimasi_untung_semua_pekerjaan: ringkasan.untungPekerjaan,
      piutang_belum_dibayar: belumDibayar,
      jumlah_pekerjaan: {
        aktif: jobs.filter((j) => (STATUS_AKTIF as readonly string[]).includes(j.status) && j.status !== "selesai").length,
        selesai_belum_dibayar: jobs.filter((j) => j.status === "selesai").length,
        dibayar: jobs.filter((j) => j.status === "dibayar").length,
>>>>>>> 45163899fb737ebd9fd5176ae213b20f6a272e94
      },
      peringatan_proaktif: peringatan.map((p) => p.pesan),
      pekerjaan_servis: ringkasanPekerjaan,
      transaksi_terbaru: ringkasanTransaksi,
      stok_sparepart_sisa: stok.map((s) => ({
        nama_item: s.nama_item,
        qty_sisa: s.qty_sisa,
        harga_beli: s.harga_beli,
      })),
      aturan_toko_agen: aturan.map((a) => `${a.toko} -> ${a.kategori}`),
      pertanyaan_agen_menunggu: pertanyaan.map((q) => ({
        pertanyaan: q.pertanyaan,
        alasan: q.alasan,
      })),
      kategori_kustom: kustom.map((k) => `${k.name} (${k.tipe})`),
    };

    const systemInstruction = `Kamu adalah Asisten AI ServisMate, rekan pembukuan cerdas untuk teknisi servis elektronik & rumah tangga di Indonesia.
Tugasmu adalah menjawab pertanyaan teknisi dan menganalisis SELURUH data usaha (pekerjaan servis, untung/rugi per pekerjaan, arus kas masuk/keluar, piutang belum dibayar, tren biaya sparepart, stok sparepart sisa, garansi, dan aturan agen).

Aturan jawaban:
1. Gunakan Bahasa Indonesia sehari-hari yang ramah, jelas, dan langsung ke inti (to the point).
2. Selalu format nominal uang dengan format Rupiah Indonesia seperti Rp150.000 atau -Rp30.000.
3. Jawab secara jujur HANYA berdasarkan data aktual di bawah ini. Jika data kosong atau belum ada catatan untuk topik tertentu, katakan dengan jelas bahwa belum ada datanya.
4. Untuk permintaan analisis menyeluruh, susun poin-poin singkat yang terstruktur (ringkasan kas & untung, piutang/margin kritis, stok & saran praktis).
5. Kategori "Ambil Pribadi" adalah uang usaha yang diambil pemilik: bukan biaya usaha dan tidak mengurangi laba. Total tagihan pekerjaan = tarif_jasa + harga_sparepart; pakai sisa_tagihan untuk piutang.
6. Gunakan format markdown ringan (bullet \`-\` dan **tebal** untuk angka/nama penting), maksimal sekitar 4–6 poin agar nyaman dibaca di layar HP.

DATA AKTUAL SERVISMATE:
${JSON.stringify(konteksUsaha)}`;

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const primaryModel = process.env.GEMINI_CHAT_MODEL || "gemini-4-hydrogen";
    const turnInput = [
      ...riwayat.map((m) =>
        m.peran === "pengguna"
          ? { type: "user_input" as const, content: [{ type: "text" as const, text: m.teks }] }
          : { type: "model_output" as const, content: [{ type: "text" as const, text: m.teks }] },
      ),
      { type: "user_input" as const, content: [{ type: "text" as const, text: pesan }] },
    ];

    let balasan: string | undefined;
    let lastError: unknown;

    try {
      const interaction = await ai.interactions.create({
        model: primaryModel,
        input: turnInput,
        system_instruction: systemInstruction,
        store: false,
      });
      balasan = interaction.output_text?.trim();
    } catch (err) {
      lastError = err;
      const info = infoErrorGemini(err);
      if (info.authError) {
        return NextResponse.json(
          { error: "GEMINI_API_KEY tidak valid. Periksa kembali kunci di pengaturan Secrets." },
          { status: 403 },
        );
      }
      // Fallback otomatis ke model standar bila Interactions API / gemini-4-hydrogen tidak tersedia pada kunci/env ini.
      const fallbackModels = Array.from(
        new Set([
          process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
          process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash",
          "gemini-2.5-flash",
        ]),
      );
      const contents = [
        ...riwayat.map((m) => ({
          role: m.peran === "pengguna" ? ("user" as const) : ("model" as const),
          parts: [{ text: m.teks }],
        })),
        { role: "user" as const, parts: [{ text: pesan }] },
      ];
      for (const model of fallbackModels) {
        try {
          const res = await ai.models.generateContent({
            model,
            contents,
            config: {
              systemInstruction,
              httpOptions: { timeout: 25_000 },
            },
          });
          balasan = res.text?.trim();
          if (balasan) break;
        } catch (fallbackErr) {
          lastError = fallbackErr;
          const fbInfo = infoErrorGemini(fallbackErr);
          if (fbInfo.authError) {
            return NextResponse.json(
              { error: "GEMINI_API_KEY tidak valid. Periksa kembali kunci di pengaturan Secrets." },
              { status: 403 },
            );
          }
        }
      }
    }

    if (balasan) {
      return NextResponse.json({ balasan });
    }

    if (lastError) {
      const info = infoErrorGemini(lastError);
      if (info.quotaError) {
        return NextResponse.json(
          { error: "Kuota AI sedang penuh atau server sibuk. Coba beberapa saat lagi." },
          { status: 429 },
        );
      }
      if (info.modelError) {
        return NextResponse.json(
          { error: "Model AI tidak tersedia. Periksa konfigurasi model Gemini." },
          { status: 404 },
        );
      }
      console.error("Chatbot AI gagal:", lastError);
      return NextResponse.json({ error: "Gagal menghubungi Asisten AI. Coba lagi sebentar lagi." }, { status: 500 });
    }

    return NextResponse.json({ error: "AI tidak mengembalikan jawaban. Coba lagi." }, { status: 502 });
  } catch (error) {
    console.error("Chatbot AI crash:", error);
    return NextResponse.json(
      { error: "Terjadi gangguan saat memproses data untuk Asisten AI. Coba lagi sebentar lagi." },
      { status: 500 },
    );
  }
}
