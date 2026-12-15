-- Lanjutan ServisMate v4.0: garansi, kategori kustom, stok sisa, klaim garansi, ringkasan mingguan.

alter table public.jobs
  add column if not exists garansi_hingga date;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(trim(name)) > 0),
  tipe text not null default 'keluar' check (tipe in ('masuk', 'keluar')),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.stock_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nama_item text not null check (length(trim(nama_item)) > 0),
  qty_sisa integer not null default 1 check (qty_sisa >= 0),
  harga_beli bigint not null default 0 check (harga_beli >= 0),
  transaction_id uuid references public.transactions on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.warranty_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  job_id uuid not null references public.jobs on delete cascade,
  tanggal date not null default current_date,
  keluhan text not null check (length(trim(keluhan)) > 0),
  biaya_tambahan bigint not null default 0 check (biaya_tambahan >= 0),
  transaction_id uuid references public.transactions on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.weekly_summaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  minggu_mulai date not null,
  pendapatan bigint not null default 0,
  pengeluaran bigint not null default 0,
  untung bigint not null default 0,
  piutang bigint not null default 0,
  isi jsonb not null default '{}',
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['categories','stock_items','warranty_claims','weekly_summaries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "pemilik" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.categories, public.stock_items, public.warranty_claims, public.weekly_summaries
to authenticated;
