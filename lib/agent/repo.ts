import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Repo } from "./agen";
import { AgenError } from "./error";

/** Escape wildcard LIKE supaya nama toko dicocokkan persis (tanpa beda huruf besar/kecil). */
export const persis = (s: string) => s.trim().replace(/[\\%_]/g, (c) => `\\${c}`);

export function repoSupabase(supabase: SupabaseClient, userId: string): Repo {
  const gagal = (konteks: string, error: { message: string } | null) => {
    if (error) throw new Error(`${konteks}: ${error.message}`);
  };

  return {
    async jobsAktif() {
      const { data, error } = await supabase
        .from("jobs")
        .select("id, pelanggan, perangkat, kerusakan")
        // Pekerjaan selesai tapi belum dibayar masih bisa menerima biaya (mis. sparepart dibayar belakangan).
        .in("status", ["dikerjakan", "selesai"])
        .order("created_at", { ascending: false });
      gagal("jobs", error);
      return data ?? [];
    },

    async aturan(toko) {
      const { data, error } = await supabase.from("category_rules").select("kategori").ilike("toko", persis(toko)).maybeSingle();
      gagal("aturan", error);
      return data?.kategori ?? null;
    },

    async cariDuplikat(toko, tanggal, total) {
      const { data, error } = await supabase
        .from("transactions")
        .select("id")
        .ilike("toko", persis(toko))
        .eq("tanggal", tanggal)
        .eq("total", total)
        .limit(1);
      gagal("duplikat", error);
      return data?.[0] ?? null;
    },

    async unduhFoto(path) {
      if (!path.startsWith(`${userId}/`)) throw new AgenError("VALIDASI", "Foto bukan milik pengguna ini.");
      const { data, error } = await supabase.storage.from("struk").download(path);
      if (error || !data) throw new AgenError("FOTO_TIDAK_TERBACA");
      return { base64: Buffer.from(await data.arrayBuffer()).toString("base64"), mime: data.type || "image/jpeg" };
    },

    async simpanReceipt(path, hasil) {
      const { data, error } = await supabase
        .from("receipts")
        .insert({ path_foto: path, hasil_ekstraksi: hasil, confidence: hasil.confidence })
        .select("id")
        .single();
      gagal("receipt", error);
      return data!.id;
    },

    // shortcut: 4 insert berurutan, tidak atomik; pindahkan ke fungsi RPC Postgres bila ada laporan data setengah tersimpan.
    async simpanTransaksi(t) {
      const { items, langkah, pertanyaan, ...baris } = t;
      const { data: tx, error } = await supabase.from("transactions").insert(baris).select("id").single();
      gagal("transaksi", error);
      const transaksiId = tx!.id as string;

      if (items.length) {
        const r = await supabase.from("transaction_items").insert(items.map((i) => ({ ...i, transaction_id: transaksiId })));
        gagal("item", r.error);
      }
      const r2 = await supabase
        .from("agent_steps")
        .insert(langkah.map((l, i) => ({ transaction_id: transaksiId, urutan: i + 1, aksi: l.aksi, selesai: l.selesai })));
      gagal("langkah", r2.error);

      let pertanyaanId: string | null = null;
      if (pertanyaan) {
        const { data: q, error: e3 } = await supabase
          .from("agent_questions")
          .insert({ ...pertanyaan, transaction_id: transaksiId })
          .select("id")
          .single();
        gagal("pertanyaan", e3);
        pertanyaanId = q!.id;
      }
      return { transaksiId, pertanyaanId };
    },
  };
}
