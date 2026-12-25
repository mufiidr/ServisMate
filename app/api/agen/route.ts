import { revalidatePath } from "next/cache";
import { z } from "zod";
import { jalankanAgen } from "@/lib/agent/agen";
import { AgenError, PESAN_ERROR } from "@/lib/agent/error";
import { buatGemini } from "@/lib/agent/gemini";
import { repoSupabase } from "@/lib/agent/repo";
import { denganPengguna } from "@/lib/supabase/server";

const Input = z.discriminatedUnion("jenis", [
  z.object({ jenis: z.literal("foto"), path: z.string().min(3).max(300) }),
  z.object({
    jenis: z.literal("chat"),
    teks: z.string().trim().min(3).max(500),
    // Dari antrean HP (spec catat-offline): id menjadi id transaksi, dibuat menentukan tanggalnya.
    id: z.uuid().optional(),
    dibuat: z.iso.datetime().optional(),
    pemilik: z.string().max(100).optional(),
  }),
]);

export const maxDuration = 60;

/** Lebih tua dari ini, permintaan yang membuatnya pasti sudah berhenti. */
const BATAS_PROSES_MS = 2 * maxDuration * 1000;

/** True bila catatan ini sudah tercatat lengkap. Draf tanpa pertanyaan berarti penyimpanannya terhenti: dibuang agar diproses ulang. */
async function sudahTercatat(supabase: Awaited<ReturnType<typeof denganPengguna>>["supabase"], id: string): Promise<boolean> {
  const { data: tx, error } = await supabase.from("transactions").select("id, menunggu_konfirmasi, created_at").eq("id", id).maybeSingle();
  if (error) throw new AgenError("GANGGUAN");
  if (!tx) return false;
  if (!tx.menunggu_konfirmasi) return true;
  const { data: tanya, error: e } = await supabase.from("agent_questions").select("id").eq("transaction_id", id).limit(1);
  if (e) throw new AgenError("GANGGUAN");
  if (tanya?.length) return true;
  if (Date.now() - new Date(tx.created_at).getTime() < BATAS_PROSES_MS) throw new AgenError("GANGGUAN");
  const { error: gagal } = await supabase.from("transactions").delete().eq("id", id);
  if (gagal) throw new AgenError("GANGGUAN");
  return false;
}

export async function POST(request: Request) {
  const input = Input.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ ok: false, kode: "VALIDASI", pesan: PESAN_ERROR.VALIDASI }, { status: 400 });

  try {
    const { supabase, userId, gangguan } = await denganPengguna();
    if (gangguan) return Response.json({ ok: false, kode: "GANGGUAN", pesan: PESAN_ERROR.GANGGUAN }, { status: 503 });

    let sekarang = new Date();
    if (input.data.jenis === "chat") {
      const { id, dibuat, pemilik } = input.data;
      if (pemilik && pemilik !== userId) {
        return Response.json({ ok: false, kode: "AKUN_LAIN", pesan: "Akun di HP ini sudah berganti. Muat ulang halaman." }, { status: 409 });
      }
      if (id && (await sudahTercatat(supabase, id))) {
        return Response.json({ ok: true, hasil: { pesan: "Catatan ini sudah tercatat." }, pertanyaan: null });
      }
      // Jam HP yang terlalu maju tidak dipercaya.
      if (dibuat && new Date(dibuat) < sekarang) sekarang = new Date(dibuat);
    }
    const hasil = await jalankanAgen(input.data, repoSupabase(supabase, userId), buatGemini(), sekarang);
    const pertanyaan = hasil.pertanyaanId
      ? (await supabase.from("agent_questions").select("id, pertanyaan, alasan, pilihan").eq("id", hasil.pertanyaanId).single()).data
      : null;
    revalidatePath("/", "layout");
    return Response.json({ ok: true, hasil, pertanyaan });
  } catch (e) {
    if (e instanceof AgenError) {
      const status = e.kode === "AI_SIBUK" || e.kode === "GANGGUAN" ? 503 : e.kode === "AI_BELUM_AKTIF" ? 501 : 422;
      return Response.json({ ok: false, kode: e.kode, pesan: e.message }, { status });
    }
    console.error("Agen gagal:", e);
    return Response.json({ ok: false, kode: "AGEN_GAGAL", pesan: PESAN_ERROR.AGEN_GAGAL }, { status: 500 });
  }
}
