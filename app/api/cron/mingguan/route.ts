import { NextResponse } from "next/server";
import { semuaPekerjaan, transaksiRingkas } from "@/lib/data";
import { sisaTagihan } from "@/lib/domain/pekerjaan";
import { diambilPribadi, hariIni, pengeluaranUsaha, rupiah, tambahHari } from "@/lib/domain/uang";
import { denganPengguna } from "@/lib/supabase/server";

/**
 * Ringkasan mingguan otomatis (KF-21 / Vercel Cron setiap Senin).
 * Menghitung pendapatan, pengeluaran, untung, dan piutang 7 hari terakhir dan menyimpannya ke weekly_summaries.
 */
export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (cronSecret && auth !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  }

  try {
    const [jobs, tx, ctx] = await Promise.all([semuaPekerjaan(), transaksiRingkas(), denganPengguna()]);
    const hari = hariIni();
    const mingguMulai = tambahHari(hari, -6);

    const txMinggu = tx.filter((t) => !t.menunggu_konfirmasi && t.tanggal >= mingguMulai && t.tanggal <= hari);
    const pendapatan = txMinggu.filter((t) => t.tipe === "masuk").reduce((n, t) => n + t.total, 0);
    const pengeluaran = pengeluaranUsaha(txMinggu);
    const pribadi = diambilPribadi(txMinggu);
    const untung = pendapatan - pengeluaran;
    const piutang = jobs.filter((j) => j.status === "selesai").reduce((n, j) => n + Math.max(sisaTagihan(j, tx), 0), 0);

    const isi = {
      periode: `${mingguMulai} s.d. ${hari}`,
      ringkas: `Pendapatan ${rupiah(pendapatan)}, pengeluaran usaha ${rupiah(pengeluaran)}, untung bersih ${rupiah(untung)}, piutang ${rupiah(piutang)}, diambil pribadi ${rupiah(pribadi)}.`,
    };

    await ctx.supabase.from("weekly_summaries").insert({
      minggu_mulai: mingguMulai,
      pendapatan,
      pengeluaran,
      untung,
      piutang,
      isi,
    });

    return NextResponse.json({
      ok: true,
      minggu_mulai: mingguMulai,
      pendapatan,
      pengeluaran,
      untung,
      piutang,
      isi,
    });
  } catch (e) {
    console.error("Cron mingguan gagal:", e);
    return NextResponse.json({ ok: false, error: "Gagal menyusun ringkasan mingguan." }, { status: 500 });
  }
}
