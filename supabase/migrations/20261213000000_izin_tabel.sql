-- Proyek Supabase Cloud baru tidak lagi memberi izin tabel public secara otomatis.
-- Akses tetap dibatasi RLS per pengguna; sesi anonim memakai role authenticated.
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.jobs, public.receipts, public.transactions, public.transaction_items,
  public.category_rules, public.agent_questions, public.agent_steps
to authenticated;
