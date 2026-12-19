-- Cron ringkasan mingguan memakai service role (spec ringkasan-mingguan).
-- Service role melewati RLS, tetapi tetap butuh izin tabel; proyek ini tidak memberikannya secara default.
-- Izin dibatasi ke yang dipakai cron: baca jobs dan transactions, tulis weekly_summaries.
grant usage on schema public to service_role;
grant select on public.jobs, public.transactions to service_role;
grant select, insert, update on public.weekly_summaries to service_role;
