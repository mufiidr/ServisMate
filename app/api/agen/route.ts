import { revalidatePath } from "next/cache";
import { z } from "zod";
import { jalankanAgen } from "@/lib/agent/agen";
import { AgenError, PESAN_ERROR } from "@/lib/agent/error";
import { buatGemini } from "@/lib/agent/gemini";
import { repoSupabase } from "@/lib/agent/repo";
import { denganPengguna } from "@/lib/supabase/server";

const Input = z.discriminatedUnion("jenis", [
  z.object({ jenis: z.literal("foto"), path: z.string().min(3).max(300) }),
  z.object({ jenis: z.literal("chat"), teks: z.string().trim().min(3).max(500) }),
]);

export const maxDuration = 60;

export async function POST(request: Request) {
  const input = Input.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ ok: false, kode: "VALIDASI", pesan: PESAN_ERROR.VALIDASI }, { status: 400 });

  try {
    const { supabase, userId, gangguan } = await denganPengguna();
    if (gangguan) return Response.json({ ok: false, kode: "GANGGUAN", pesan: "Layanan sedang gangguan. Coba lagi sebentar." }, { status: 503 });
    const hasil = await jalankanAgen(input.data, repoSupabase(supabase, userId), buatGemini());
    const pertanyaan = hasil.pertanyaanId
      ? (await supabase.from("agent_questions").select("id, pertanyaan, alasan, pilihan").eq("id", hasil.pertanyaanId).single()).data
      : null;
    revalidatePath("/", "layout");
    return Response.json({ ok: true, hasil, pertanyaan });
  } catch (e) {
    if (e instanceof AgenError) {
      const status = e.kode === "AI_SIBUK" ? 503 : e.kode === "AI_BELUM_AKTIF" ? 501 : 422;
      return Response.json({ ok: false, kode: e.kode, pesan: e.message }, { status });
    }
    console.error("Agen gagal:", e);
    return Response.json({ ok: false, kode: "AGEN_GAGAL", pesan: PESAN_ERROR.AGEN_GAGAL }, { status: 500 });
  }
}
