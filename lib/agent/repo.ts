import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { STATUS_AKTIF } from "@/lib/domain/pekerjaan";
import type { Repo } from "./agen";
import { AgenError } from "./error";

/** Escape wildcard LIKE supaya nama toko dicocokkan persis (tanpa beda huruf besar/kecil). */
export const persis = (s: string) => s.trim().replace(/[\\%_]/g, (c) => `\\${c}`);

export function repoSupabase(supabase: SupabaseClient, userId: string): Repo {
  const gagal = (konteks: string, error: { message: string; code?: string } | null) => {
    if (!error) return;
    const pesan = `${konteks}: ${error.message}`;
    // Kelas 22/23 = nilainya ditolak database: Error biasa dikembalikan ke model agar diperbaiki.
    if (/^2[23]/.test(error.code ?? "")) throw new Error(pesan);
    console.error("Repo agen gagal:", pesan);
    throw new AgenError("GANGGUAN");
  };

  return {
    async jobsAktif() {
      const { data, error } = await supabase
        .from("jobs")
        .select("id, pelanggan, perangkat, kerusakan, status")
        // Termasuk siap diambil yang belum lunas (sparepart bisa dibayar belakangan); batal dan lunas tidak.
        .in("status", [...STATUS_AKTIF])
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

    // shortcut: 4 insert berurutan dengan pembatalan, tidak atomik; pindahkan ke fungsi RPC Postgres bila ada laporan data setengah tersimpan.
    async simpanTransaksi(t) {
      const { items, langkah, pertanyaan, ...baris } = t;
      const { data: tx, error } = await supabase.from("transactions").insert(baris).select("id").single();
      if (error?.code === "23505" && t.id) {
        const { data: lama, error: e } = await supabase.from("transactions").select("id").eq("id", t.id).maybeSingle();
        gagal("transaksi", e);
        // Kiriman lain sedang menyimpannya dan masih bisa gagal: minta HP mencoba lagi, jangan bilang sudah tercatat.
        throw new AgenError(lama ? "GANGGUAN" : "VALIDASI");
      }
      gagal("transaksi", error);
      const transaksiId = tx!.id as string;

      try {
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
      } catch (e) {
        // Tanpa ini, kiriman ulang mengira transaksi yang belum lengkap sudah selesai.
        await supabase.from("transactions").delete().eq("id", transaksiId);
        throw e;
      }
    },

    async stokTersisa(kataKunci) {
      const { data } = await supabase
        .from("stock_items")
        .select("nama_item, qty_sisa, harga_beli")
        .gt("qty_sisa", 0);
      const q = kataKunci.trim().toLowerCase();
      return ((data ?? []) as { nama_item: string; qty_sisa: number; harga_beli: number }[]).filter(
        (s) => !q || s.nama_item.toLowerCase().includes(q),
      );
    },

    async riwayatHarga(kataKunci) {
      const { data } = await supabase
        .from("transactions")
        .select("toko, tanggal, transaction_items(nama_item, harga, subtotal)")
        .eq("tipe", "keluar")
        .limit(50);
      const q = kataKunci.trim().toLowerCase();
      const hasil: { toko: string; nama_item: string; harga: number; tanggal: string }[] = [];
      for (const tx of (data ?? []) as unknown as {
        toko: string | null;
        tanggal: string;
        transaction_items: { nama_item: string; harga: number; subtotal: number }[];
      }[]) {
        if (!tx.toko) continue;
        for (const it of tx.transaction_items ?? []) {
          if (!q || it.nama_item.toLowerCase().includes(q)) {
            hasil.push({
              toko: tx.toko,
              nama_item: it.nama_item,
              harga: it.harga || it.subtotal,
              tanggal: tx.tanggal,
            });
          }
        }
      }
      return hasil.sort((a, b) => a.harga - b.harga).slice(0, 5);
    },
  };
}
