import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AKUN_LAIN, DariHp, waktuTulis } from "@/lib/antrean-server";
import { PESAN_ERROR } from "@/lib/agent/error";
import { FORM_TAMBAH, type JenisForm } from "@/lib/domain/form-tambah";
import { hariIni } from "@/lib/domain/uang";
import { denganPengguna } from "@/lib/supabase/server";
import { tambahData } from "@/lib/tambah";

const Input = z.object({
  ...DariHp.required().shape,
  jenis: z.enum(Object.keys(FORM_TAMBAH) as [JenisForm, ...JenisForm[]]),
  isi: z.record(z.string(), z.string().max(500)),
});

const jawab = (status: number, kode: string, pesan: string) => Response.json({ ok: false, kode, pesan }, { status });

/** Semua form yang menambah data, saat online maupun dari antrean HP (spec catat-offline). Isian form diperiksa di tambahData. */
export async function POST(request: Request) {
  const input = Input.safeParse(await request.json().catch(() => null));
  if (!input.success) return jawab(400, "VALIDASI", PESAN_ERROR.VALIDASI);
  const { id, jenis, dibuat, pemilik, isi } = input.data;

  let akun: Awaited<ReturnType<typeof denganPengguna>>;
  try {
    akun = await denganPengguna();
  } catch {
    // denganPengguna mengalihkan ke /masuk; HP butuh jawaban, bukan pengalihan.
    return jawab(401, "SESI", "Sesi habis. Muat ulang halaman.");
  }
  if (akun.gangguan) return jawab(503, "GANGGUAN", PESAN_ERROR.GANGGUAN);
  if (pemilik !== akun.userId) return AKUN_LAIN();

  const waktu = waktuTulis(dibuat);
  // Tanggal bawaan form berasal dari jam HP; ikut dikoreksi bila jamnya terlalu maju.
  if (isi.tanggal === hariIni(new Date(dibuat))) isi.tanggal = hariIni(waktu);
  try {
    const hasil = await tambahData({ supabase: akun.supabase, userId: akun.userId, id }, jenis, isi, waktu);
    if (!hasil.ok) return jawab(hasil.gangguan ? 503 : 422, hasil.gangguan ? "GANGGUAN" : "DITOLAK", hasil.pesan);
    revalidatePath("/", "layout");
    return Response.json({ ok: true, pesan: hasil.pesan });
  } catch (e) {
    console.error("Tambah data gagal:", e);
    return jawab(500, "GANGGUAN", PESAN_ERROR.GANGGUAN);
  }
}
