# Design

## Context

- Tabel `stock_items` (migrasi `20261214000000_fitur_lengkap.sql`): `nama_item`, `qty_sisa ≥ 0`, `harga_beli`, `transaction_id` opsional. RLS policy "pemilik" dibuat lewat loop `format(...)` di migrasi itu.
- `ubahQtyStok(id, delta)` di `app/actions.ts` **menghapus** baris stok bila jumlah menjadi 0.
- `untungPekerjaan(job, transaksi)` dipakai di `app/pekerjaan/page.tsx` dan `app/pekerjaan/[id]/page.tsx`. Peringatan margin di `hitungPeringatan` menghitung `pengeluaranPekerjaan` sendiri.
- Stok bisa berasal dari sisa belanja yang sudah tercatat sebagai pengeluaran (bisa dikaitkan ke pekerjaan lain, bisa juga tidak).

## Goals / Non-Goals

**Goals:**
- Modal stok terpakai masuk ke untung pekerjaan, tanpa mengubah arus kas.
- Riwayat pemakaian tetap utuh walaupun baris stok terhapus saat habis.

**Non-Goals:**
- Tidak mengubah perilaku tambah stok, tombol +/−, atau `cek_stok`.

## Decisions

### 1. Tabel `stock_usages` dengan snapshot
Migrasi `20261220000000_pemakaian_stok.sql`:
```sql
create table if not exists public.stock_usages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  job_id uuid not null references public.jobs on delete cascade,
  stock_item_id uuid references public.stock_items on delete set null,
  nama_item text not null check (length(trim(nama_item)) > 0),
  qty integer not null check (qty >= 1),
  harga_beli bigint not null check (harga_beli >= 0),
  created_at timestamptz not null default now()
);
create index if not exists stock_usages_job on public.stock_usages (job_id);
alter table public.stock_usages enable row level security;
create policy "pemilik" on public.stock_usages for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.stock_usages to authenticated;
```
(Pola `grant` disesuaikan dengan `20261213000000_izin_tabel.sql` saat implementasi.)
- **Alasan snapshot `nama_item` dan `harga_beli`:** baris stok bisa terhapus saat habis (`on delete set null`), tetapi modal pekerjaan tidak boleh hilang.
- **Alternatif ditolak:** mencatat pemakaian sebagai transaksi `keluar` yang dikaitkan ke pekerjaan. Cara ini menghitung uang keluar dua kali di laporan kas, karena pembelian stok sudah tercatat.

### 2. Aksi server
- `pakaiStok(jobId, stockItemId, qty)`: validasi Zod (`qty` bulat ≥ 1). Tolak bila pekerjaan `dibayar`/`batal`. Update stok dengan kunci optimistik `.eq('qty_sisa', lama)` ke `lama − qty` (hapus baris bila 0, mengikuti perilaku yang ada), lalu insert `stock_usages`. Bila insert gagal, kembalikan jumlah stok.
- `kembalikanStok(usageId)`: tolak bila pekerjaan `dibayar`/`batal`. Bila `stock_item_id` masih ada, tambah `qty_sisa`. Bila tidak, insert baris stok baru dari snapshot. Lalu hapus pemakaian.
- Supabase JS tidak menyediakan transaksi multi-statement dari klien. Urutan "ubah stok → catat pemakaian → kompensasi bila gagal" dipilih agar kegagalan tidak membuat stok hilang tanpa jejak. Fungsi RPC Postgres dipertimbangkan, tetapi ditunda agar pola tetap sama dengan aksi lain.

### 3. Domain
- `modalStokPekerjaan(jobId, pemakaian)` = Σ `qty × harga_beli`.
- `untungPekerjaan(job, transaksi, pemakaian = [])`: parameter ketiga opsional agar pemanggil lama tetap kompilasi, lalu semua pemanggil diperbarui.
- `hitungPeringatan(jobs, transaksi, hariIni, pemakaian = [])`: margin memakai `keluar = pengeluaranPekerjaan + modalStokPekerjaan`, dengan teks peringatan yang sama ("sparepart Rp…").

### 4. UI
- Detail pekerjaan: bagian "Sparepart dari stok" (daftar + tombol "Kembalikan ke Stok") dan panel "Pakai dari Stok" berisi `select` stok (nama, sisa, harga) dan input jumlah. Panel disembunyikan bila stok kosong atau pekerjaan Lunas/Batal.
- Data: `lib/data.ts` mendapat `pemakaianStok(jobId?)`. Halaman daftar pekerjaan dan beranda memuat semua pemakaian milik pengguna sekali saja (volume kecil).

## Risks / Trade-offs

- [Sisa sparepart dari pekerjaan A sudah tercatat sebagai pengeluaran pekerjaan A, lalu dipakai di pekerjaan B, sehingga modalnya terhitung di dua pekerjaan] → Diterima di change ini. Teknisi biasanya mencatat stok sisa dari belanja grosir yang tidak dikaitkan ke pekerjaan. Pemindahan modal antarpekerjaan dicatat sebagai out of scope.
- [Balapan dua pemakaian bersamaan] → Kunci optimistik pada `qty_sisa`. Bila gagal, tampilkan "Stok berubah. Muat ulang halaman."
- [Pekerjaan dihapus] → `on delete cascade` menghapus pemakaian tanpa mengembalikan stok. Ini sesuai perilaku hapus pekerjaan yang sudah ada, yang juga tidak mengembalikan transaksi.

## Migration Plan

1. Jalankan migrasi (tabel baru, aman diulang).
2. Deploy kode. Pekerjaan lama tidak punya pemakaian stok, sehingga untungnya tidak berubah.
3. Rollback: kembalikan kode. Tabel boleh tetap ada.
