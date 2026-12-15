-- Janji selesai per pekerjaan. Change OpenSpec: tambah-janji-selesai.

alter table public.jobs add column if not exists janji_selesai date;

alter table public.jobs drop constraint if exists jobs_janji_setelah_masuk;
alter table public.jobs add constraint jobs_janji_setelah_masuk
  check (janji_selesai is null or janji_selesai >= tanggal_masuk);

-- RLS: policy pemilik di public.jobs sudah berlaku untuk kolom baru.
