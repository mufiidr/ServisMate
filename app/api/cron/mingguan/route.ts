import { NextResponse } from "next/server";
import { mingguLalu, susunRingkasanMingguan } from "@/lib/domain/ringkasan";
import type { Pekerjaan, TransaksiRingkas } from "@/lib/domain/pekerjaan";
import { hariIni } from "@/lib/domain/uang";
import { PESAN_KUNCI_ADMIN_KOSONG, supabaseAdmin } from "@/lib/supabase/admin";

export const maxDuration = 60;

type Milik = { user_id: string };

/**
 * Ringkasan mingguan otomatis (KF-21, spec ringkasan-mingguan). Dipanggil Vercel Cron setiap Senin 01.00 WIB.
 * Menyusun ringkasan minggu lalu untuk setiap pengguna yang punya data, lalu menyimpannya ke weekly_summaries.
 */
export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return NextResponse.json({ error: "CRON_SECRET belum diisi." }, { status: 503 });
  if (req.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  }

  try {
    const db = supabaseAdmin();
    // shortcut: semua baris dimuat sekaligus; ganti dengan paginasi per pengguna bila total baris melewati puluhan ribu.
    const [jobs, tx] = await Promise.all([
      db.from("jobs").select("*"),
      db.from("transactions").select("user_id, tanggal, total, tipe, kategori, job_id, menunggu_konfirmasi, toko, tempo, tempo_lunas"),
    ]);
    if (jobs.error) throw new Error(jobs.error.message);
    if (tx.error) throw new Error(tx.error.message);

    const hari = hariIni();
    const baris = susunRingkasanMingguan({
      jobs: (jobs.data ?? []) as (Pekerjaan & Milik)[],
      transaksi: (tx.data ?? []) as (TransaksiRingkas & Milik)[],
      hari,
    });
    if (baris.length > 0) {
      const { error } = await db.from("weekly_summaries").upsert(baris, { onConflict: "user_id,minggu_mulai" });
      if (error) throw new Error(error.message);
    }

    return NextResponse.json({ ok: true, minggu_mulai: mingguLalu(hari).mulai, jumlah_pengguna: baris.length });
  } catch (e) {
    const pesan = e instanceof Error ? e.message : String(e);
    if (pesan === PESAN_KUNCI_ADMIN_KOSONG) return NextResponse.json({ ok: false, error: pesan }, { status: 500 });
    console.error("Cron mingguan gagal:", pesan);
    return NextResponse.json({ ok: false, error: "Gagal menyusun ringkasan mingguan." }, { status: 500 });
  }
}
