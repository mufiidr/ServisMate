-- Alur servis teknisi: status lengkap, harga sparepart ke pelanggan, tanda terima.
-- Change OpenSpec: perkuat-alur-servis-teknisi.

-- Constraint check inline di kolom status otomatis bernama jobs_status_check.
alter table public.jobs drop constraint if exists jobs_status_check;
alter table public.jobs add constraint jobs_status_check
  check (status in ('diterima', 'dikerjakan', 'menunggu_sparepart', 'selesai', 'dibayar', 'batal'));
alter table public.jobs alter column status set default 'diterima';

alter table public.jobs
  add column if not exists harga_sparepart bigint not null default 0 check (harga_sparepart >= 0),
  add column if not exists merek_tipe text,
  add column if not exists nomor_seri text,
  add column if not exists kelengkapan text,
  add column if not exists kondisi_awal text,
  add column if not exists foto_perangkat text;

-- RLS: policy pemilik di public.jobs sudah berlaku untuk kolom baru.
-- Foto perangkat memakai bucket privat 'struk' di folder <uid>/perangkat/, tercakup policy yang ada.
