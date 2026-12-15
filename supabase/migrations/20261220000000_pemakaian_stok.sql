-- Pemakaian stok sparepart untuk pekerjaan. Change OpenSpec: pakai-stok-ke-pekerjaan.
-- nama_item dan harga_beli disimpan sebagai snapshot agar modal pekerjaan tetap ada walau baris stok terhapus saat habis.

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
drop policy if exists "pemilik" on public.stock_usages;
create policy "pemilik" on public.stock_usages for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.stock_usages to authenticated;
