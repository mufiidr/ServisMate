-- Ringkasan mingguan: paling banyak satu baris per pengguna per minggu (spec ringkasan-mingguan).
-- Sisakan baris terbaru bila sudah ada duplikat lama.
delete from public.weekly_summaries w
using public.weekly_summaries n
where w.user_id = n.user_id
  and w.minggu_mulai = n.minggu_mulai
  and (w.created_at, w.id) < (n.created_at, n.id);

create unique index if not exists weekly_summaries_user_minggu
  on public.weekly_summaries (user_id, minggu_mulai);

-- RLS policy "pemilik" dan grant ke authenticated sudah ada sejak 20261214000000_fitur_lengkap.sql.
-- Cron menulis lewat service role (melewati RLS) dengan user_id diisi eksplisit.
