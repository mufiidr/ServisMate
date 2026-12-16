-- Utang ke toko: pengeluaran tempo dan tanggal pelunasannya.
-- Change OpenSpec: tambah-utang-toko.

alter table public.transactions
  add column if not exists tempo boolean not null default false,
  add column if not exists tempo_lunas date;

alter table public.transactions drop constraint if exists transactions_tempo_keluar;
alter table public.transactions add constraint transactions_tempo_keluar check (not tempo or tipe = 'keluar');

alter table public.transactions drop constraint if exists transactions_tempo_lunas;
alter table public.transactions add constraint transactions_tempo_lunas check (tempo_lunas is null or tempo);

-- RLS: policy pemilik di public.transactions sudah berlaku untuk kolom baru.
