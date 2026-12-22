-- Profil pengguna dan foto profil (spec profil-pengguna).
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9._]{3,20}$'),
  nama_lengkap text check (char_length(nama_lengkap) <= 80),
  nama_usaha text check (char_length(nama_usaha) <= 80),
  no_hp text check (no_hp ~ '^\d{8,15}$'),
  alamat text check (char_length(alamat) <= 200),
  foto_path text,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
create policy "profil pemilik baca" on public.profiles for select to authenticated
  using (user_id = (select auth.uid()));
create policy "profil pemilik ubah" on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Username dan insert hanya lewat aksi server (service role), supaya username tidak bisa direbut lewat API langsung.
grant select on public.profiles to authenticated;
grant update (nama_lengkap, nama_usaha, no_hp, alamat, foto_path, updated_at) on public.profiles to authenticated;
grant select, insert, update, delete on public.profiles to service_role;

-- Akun yang dibuat sebelum tabel ini ada: username dari email internal.
insert into public.profiles (user_id, username)
select id, split_part(email, '@', 1)
from auth.users
where email like '%@servismate.vercel.app'
on conflict do nothing;

-- Foto profil: privat, satu file per pengguna di folder <uid>/.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatar', 'avatar', false, 1048576, array['image/jpeg', 'image/png', 'image/webp']);

create policy "avatar pemilik baca" on storage.objects for select to authenticated
  using (bucket_id = 'avatar' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatar pemilik unggah" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatar' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatar pemilik ganti" on storage.objects for update to authenticated
  using (bucket_id = 'avatar' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatar pemilik hapus" on storage.objects for delete to authenticated
  using (bucket_id = 'avatar' and (storage.foldername(name))[1] = (select auth.uid())::text);
