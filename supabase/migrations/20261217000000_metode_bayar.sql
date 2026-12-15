-- Metode bayar per transaksi (tunai / transfer / qris).
-- Change OpenSpec: tambah-pembayaran-bertahap.

alter table public.transactions
  add column if not exists metode text not null default 'tunai'
  check (metode in ('tunai', 'transfer', 'qris'));

-- RLS: policy pemilik di public.transactions sudah berlaku untuk kolom baru.
