import "server-only";
import type { Pekerjaan, PemakaianStok, StatusPekerjaan, TransaksiRingkas } from "./domain/pekerjaan";
import type { Pilihan } from "./agent/agen";
import { usernameDariEmail } from "./domain/akun";
import { emailInternal, type Biodata } from "./domain/profil";
import { modeLokal, supabaseAktif } from "./supabase/konfig";
import { denganPengguna, supabaseServer } from "./supabase/server";

export type Job = Pekerjaan & {
  no_hp: string | null;
  kerusakan: string | null;
  tanggal_masuk: string;
  garansi_hingga?: string | null;
  merek_tipe: string | null;
  nomor_seri: string | null;
  kelengkapan: string | null;
  kondisi_awal: string | null;
  foto_perangkat: string | null;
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

export type AturanKategori = {
  id: string;
  toko: string;
  kategori: string;
  sumber: string;
  created_at: string;
};

export type KategoriKustom = {
  id: string;
  name: string;
  tipe: "masuk" | "keluar";
  is_default: boolean;
};

export type StokSparepart = {
  id: string;
  nama_item: string;
  qty_sisa: number;
  harga_beli: number;
  updated_at: string;
};

export type KlaimGaransi = {
  id: string;
  job_id: string;
  tanggal: string;
  keluhan: string;
  biaya_tambahan: number;
  transaction_id: string | null;
  created_at: string;
};

const KOLOM_TX =
  "id, tanggal, toko, total, kategori, tipe, job_id, metode, tempo, tempo_lunas, input_method, status, menunggu_konfirmasi, catatan, created_at, jobs(pelanggan, perangkat), transaction_items(id, nama_item, qty, harga, subtotal, is_uncertain), agent_steps(urutan, aksi, selesai)";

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

/** Signed URL foto perangkat (60 menit); null bila tidak ada atau gagal. */
export async function urlFotoPerangkat(path: string | null): Promise<string | null> {
  if (!path) return null;
  const { supabase } = await denganPengguna();
  const { data } = await supabase.storage.from("struk").createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

export async function satuPekerjaan(id: string): Promise<Job | null> {
  const { supabase } = await denganPengguna();
  return cek(await supabase.from("jobs").select("*").eq("id", id).maybeSingle());
}

// shortcut: mengambil semua pengeluaran yang terkait pekerjaan; batasi per rentang tanggal bila data > ribuan baris.
export async function transaksiRingkas(): Promise<TransaksiRingkas[]> {
  const { supabase } = await denganPengguna();
  return cek(await supabase.from("transactions").select("tanggal, total, tipe, kategori, job_id, menunggu_konfirmasi, toko, tempo, tempo_lunas"));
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

export async function semuaAturan(): Promise<AturanKategori[]> {
  const { supabase } = await denganPengguna();
  const { data, error } = await supabase
    .from("category_rules")
    .select("id, toko, kategori, sumber, created_at")
    .order("created_at", { ascending: false });
  if (error) return [];
  return (data ?? []) as AturanKategori[];
}

export async function kategoriKustom(): Promise<KategoriKustom[]> {
  const { supabase } = await denganPengguna();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, tipe, is_default")
    .order("created_at", { ascending: true });
  if (error) return [];
  return (data ?? []) as KategoriKustom[];
}

export async function semuaStok(): Promise<StokSparepart[]> {
  const { supabase } = await denganPengguna();
  const { data, error } = await supabase
    .from("stock_items")
    .select("id, nama_item, qty_sisa, harga_beli, updated_at")
    .order("updated_at", { ascending: false });
  if (error) return [];
  return (data ?? []) as StokSparepart[];
}

export type Pemakaian = PemakaianStok & { id: string; nama_item: string; stock_item_id: string | null; created_at: string };

/** Pemakaian stok milik pengguna; volume kecil, jadi daftar/beranda memuat semuanya sekali. */
export async function pemakaianStok(jobId?: string): Promise<Pemakaian[]> {
  const { supabase } = await denganPengguna();
  let q = supabase.from("stock_usages").select("id, job_id, stock_item_id, nama_item, qty, harga_beli, created_at").order("created_at", { ascending: true });
  if (jobId) q = q.eq("job_id", jobId);
  const { data, error } = await q;
  // Tabel belum dimigrasi: perlakukan sebagai tanpa pemakaian agar halaman tetap jalan.
  if (error) return [];
  return (data ?? []) as Pemakaian[];
}

export async function klaimGaransi(jobId: string): Promise<KlaimGaransi[]> {
  const { supabase } = await denganPengguna();
  const { data, error } = await supabase
    .from("warranty_claims")
    .select("id, job_id, tanggal, keluhan, biaya_tambahan, transaction_id, created_at")
    .eq("job_id", jobId)
    .order("created_at", { ascending: false });
  if (error) return [];
  return (data ?? []) as KlaimGaransi[];
}

export async function semuaKlaimGaransi(): Promise<KlaimGaransi[]> {
  const { supabase } = await denganPengguna();
  const { data, error } = await supabase
    .from("warranty_claims")
    .select("id, job_id, tanggal, keluhan, biaya_tambahan, transaction_id, created_at")
    .order("tanggal", { ascending: false });
  if (error) return [];
  return (data ?? []) as KlaimGaransi[];
}

export type RingkasanMingguan = {
  minggu_mulai: string;
  pendapatan: number;
  pengeluaran: number;
  untung: number;
  piutang: number;
  isi: { periode?: string };
};

/** Ringkasan minggu terbaru milik pengguna (RLS), atau null bila belum ada (spec ringkasan-mingguan). */
export async function ringkasanMingguanTerakhir(): Promise<RingkasanMingguan | null> {
  const { supabase } = await denganPengguna();
  const { data, error } = await supabase
    .from("weekly_summaries")
    .select("minggu_mulai, pendapatan, pengeluaran, untung, piutang, isi")
    .order("minggu_mulai", { ascending: false })
    .limit(1)
    .maybeSingle();
  // Ringkasan hanya pelengkap: gagal baca tidak boleh merusak Beranda.
  if (error) return null;
  return data as RingkasanMingguan | null;
}

export type StatusAkun = { anonim: boolean };

/** Status akun untuk ajakan buat akun, atau null bila tidak ada akun sungguhan (spec akun-pengguna). */
export async function statusAkun(): Promise<StatusAkun | null> {
  if (modeLokal()) return null;
  const { supabase } = await denganPengguna();
  // denganPengguna jatuh ke mock bila Supabase gagal; mock tidak punya akun.
  if (!supabaseAktif()) return null;
  const { data } = await supabase.auth.getClaims();
  const klaim = data?.claims;
  if (!klaim?.sub) return null;
  // Akun permanen selalu punya email (internal atau asli); sesi anonim tidak.
  return { anonim: !(typeof klaim.email === "string" && klaim.email) };
}

export type Profil = Biodata & {
  username: string;
  /** Email asli yang sudah terverifikasi, null bila login masih memakai email internal. */
  email: string | null;
  /** Email yang menunggu link konfirmasi diklik. */
  emailMenunggu: string | null;
  fotoUrl: string | null;
};

export type Identitas = { anonim: true } | { anonim: false; username: string; nama: string | null; fotoUrl: string | null };

/**
 * Identitas untuk menu samping, atau null bila belum bisa dibaca. Tidak memakai denganPengguna:
 * layout ini juga membungkus /masuk, sehingga redirect di sini akan berulang tanpa henti.
 */
export async function identitasMenu(): Promise<Identitas | null> {
  if (modeLokal()) return null;
  const supabase = await supabaseServer();
  // Setelah supabaseServer (io): supabaseAktif membaca jam, yang dilarang saat prerender.
  if (!supabaseAktif()) return null;
  try {
    const { data } = await supabase.auth.getClaims();
    const klaim = data?.claims;
    if (!klaim?.sub) return null;
    if (!klaim.email) return { anonim: true };
    const { data: p } = await supabase.from("profiles").select("username, nama_lengkap, foto_path").eq("user_id", klaim.sub).maybeSingle();
    if (!p) return null;
    const foto = p.foto_path ? await supabase.storage.from("avatar").createSignedUrl(p.foto_path, 3600) : null;
    return { anonim: false, username: p.username, nama: p.nama_lengkap, fotoUrl: foto?.data?.signedUrl ?? null };
  } catch {
    return null;
  }
}

/** Profil pengguna yang sudah masuk untuk halaman /akun, atau null (spec profil-pengguna). */
export async function profilSaya(): Promise<Profil | null> {
  if (modeLokal()) return null;
  const { supabase } = await denganPengguna();
  if (!supabaseAktif()) return null;
  const { data: u } = await supabase.auth.getUser();
  const user = u.user;
  if (!user?.email) return null;
  const { data: p } = await supabase
    .from("profiles")
    .select("username, nama_lengkap, nama_usaha, no_hp, alamat, foto_path")
    .eq("user_id", user.id)
    .maybeSingle();
  let fotoUrl: string | null = null;
  if (p?.foto_path) {
    const { data: tanda } = await supabase.storage.from("avatar").createSignedUrl(p.foto_path, 3600);
    fotoUrl = tanda?.signedUrl ?? null;
  }
  return {
    username: p?.username ?? usernameDariEmail(user.email),
    nama_lengkap: p?.nama_lengkap ?? null,
    nama_usaha: p?.nama_usaha ?? null,
    no_hp: p?.no_hp ?? null,
    alamat: p?.alamat ?? null,
    email: emailInternal(user.email) ? null : user.email,
    emailMenunggu: user.new_email ?? null,
    fotoUrl,
  };
}
