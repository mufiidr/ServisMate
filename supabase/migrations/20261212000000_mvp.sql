-- ServisMate MVP: pekerjaan, transaksi, struk, agen. Semua uang = bigint rupiah.

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  pelanggan text not null check (length(trim(pelanggan)) > 0),
  no_hp text,
  perangkat text not null check (length(trim(perangkat)) > 0),
  kerusakan text,
  status text not null default 'dikerjakan' check (status in ('dikerjakan', 'selesai', 'dibayar')),
  tarif_jasa bigint not null default 0 check (tarif_jasa >= 0),
  tanggal_masuk date not null default current_date,
  tanggal_selesai date,
  created_at timestamptz not null default now()
);

create table public.receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  path_foto text not null,
  hasil_ekstraksi jsonb,
  confidence real,
  created_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  tanggal date not null default current_date,
  toko text,
  total bigint not null check (total > 0),
  kategori text not null,
  tipe text not null check (tipe in ('masuk', 'keluar')),
  job_id uuid references public.jobs on delete set null,
  receipt_id uuid references public.receipts on delete set null,
  input_method text not null default 'manual' check (input_method in ('manual', 'foto', 'chat', 'sistem')),
  status text not null default 'ok' check (status in ('ok', 'perlu_dicek')),
  menunggu_konfirmasi boolean not null default false,
  catatan text,
  created_at timestamptz not null default now()
);

create table public.transaction_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  transaction_id uuid not null references public.transactions on delete cascade,
  nama_item text not null,
  qty integer not null default 1,
  harga bigint not null default 0,
  subtotal bigint not null default 0,
  is_uncertain boolean not null default false
);

create table public.category_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  toko text not null,
  kategori text not null,
  sumber text not null default 'jawaban_pengguna',
  created_at timestamptz not null default now()
);
create unique index category_rules_user_toko on public.category_rules (user_id, lower(toko));

create table public.agent_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  transaction_id uuid not null references public.transactions on delete cascade,
  jenis text not null default 'pekerjaan' check (jenis in ('pekerjaan', 'duplikat', 'konfirmasi')),
  pertanyaan text not null,
  alasan text,
  pilihan jsonb not null default '[]',
  jawaban text,
  status text not null default 'menunggu' check (status in ('menunggu', 'dijawab')),
  created_at timestamptz not null default now()
);

create table public.agent_steps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  transaction_id uuid not null references public.transactions on delete cascade,
  urutan integer not null,
  aksi text not null,
  hasil text,
  selesai boolean not null default true,
  created_at timestamptz not null default now()
);

create index on public.transactions (user_id, tanggal desc);
create index on public.transactions (job_id);
create index on public.transaction_items (transaction_id);
create index on public.agent_questions (user_id, status);
create index on public.agent_steps (transaction_id, urutan);

-- RLS: setiap baris hanya milik pembuatnya.
do $$
declare t text;
begin
  foreach t in array array['jobs','receipts','transactions','transaction_items','category_rules','agent_questions','agent_steps'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "pemilik" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- Storage foto struk: privat, folder <uid>/...
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('struk', 'struk', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "struk pemilik baca" on storage.objects for select to authenticated
  using (bucket_id = 'struk' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "struk pemilik unggah" on storage.objects for insert to authenticated
  with check (bucket_id = 'struk' and (storage.foldername(name))[1] = (select auth.uid())::text);
