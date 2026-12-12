import "server-only";
import type { Pekerjaan, StatusPekerjaan, TransaksiRingkas } from "./domain/pekerjaan";
import type { Pilihan } from "./agent/agen";
import { denganPengguna } from "./supabase/server";

export type Job = Pekerjaan & {
  no_hp: string | null;
  kerusakan: string | null;
  tanggal_masuk: string;
  created_at: string;
};

export type Item = { id: string; nama_item: string; qty: number; harga: number; subtotal: number; is_uncertain: boolean };
export type Langkah = { urutan: number; aksi: string; selesai: boolean };

export type Transaksi = TransaksiRingkas & {
  id: string;
  toko: string | null;
  input_method: "manual" | "foto" | "chat" | "sistem";
  status: "ok" | "perlu_dicek";
  catatan: string | null;
  created_at: string;
  jobs: { pelanggan: string; perangkat: string } | null;
  transaction_items: Item[];
  agent_steps: Langkah[];
};

export type Pertanyaan = {
  id: string;
  jenis: "pekerjaan" | "duplikat" | "konfirmasi";
  pertanyaan: string;
  alasan: string | null;
  pilihan: Pilihan[];
  transactions: { id: string; toko: string | null; total: number; kategori: string } | null;
};

const KOLOM_TX = "id, tanggal, toko, total, kategori, tipe, job_id, input_method, status, menunggu_konfirmasi, catatan, created_at, jobs(pelanggan, perangkat), transaction_items(id, nama_item, qty, harga, subtotal, is_uncertain), agent_steps(urutan, aksi, selesai)";

function cek<T>(hasil: { data: T | null; error: { message: string } | null }): T {
  if (hasil.error) throw new Error(hasil.error.message);
  return hasil.data as T;
}

export async function semuaPekerjaan(status?: StatusPekerjaan[]): Promise<Job[]> {
  const { supabase } = await denganPengguna();
  let q = supabase.from("jobs").select("*").order("created_at", { ascending: false });
  if (status) q = q.in("status", status);
  return cek(await q);
}

export async function satuPekerjaan(id: string): Promise<Job | null> {
  const { supabase } = await denganPengguna();
  return cek(await supabase.from("jobs").select("*").eq("id", id).maybeSingle());
}

// shortcut: mengambil semua pengeluaran yang terkait pekerjaan; batasi per rentang tanggal bila data > ribuan baris.
export async function transaksiRingkas(): Promise<TransaksiRingkas[]> {
  const { supabase } = await denganPengguna();
  return cek(await supabase.from("transactions").select("tanggal, total, tipe, kategori, job_id, menunggu_konfirmasi"));
}

export async function transaksi(opsi: { jobId?: string; batas?: number } = {}): Promise<Transaksi[]> {
  const { supabase } = await denganPengguna();
  let q = supabase
    .from("transactions")
    .select(KOLOM_TX)
    .order("tanggal", { ascending: false })
    .order("created_at", { ascending: false })
    .order("urutan", { referencedTable: "agent_steps" })
    .limit(opsi.batas ?? 200);
  if (opsi.jobId) q = q.eq("job_id", opsi.jobId);
  return cek(await q) as unknown as Transaksi[];
}

export async function pertanyaanMenunggu(): Promise<Pertanyaan[]> {
  const { supabase } = await denganPengguna();
  const data = cek(
    await supabase
      .from("agent_questions")
      .select("id, jenis, pertanyaan, alasan, pilihan, transactions(id, toko, total, kategori)")
      .eq("status", "menunggu")
      .order("created_at", { ascending: false }),
  );
  return data as unknown as Pertanyaan[];
}
