# Tasks

## 1. Logika domain

- [x] 1.1 Tambah fungsi `mingguLalu(hari)` di `lib/domain/ringkasan.ts`, dengan test untuk Senin, Kamis, Minggu, dan pergantian tahun (misalnya 2027-01-04 menghasilkan 2026-12-28 s.d. 2027-01-03).
- [x] 1.2 Tambah opsi `rentang: { dari, sampai }` di `ringkasKeuangan`. Test: draf dan Ambil Pribadi tidak dihitung, piutang tetap dari seluruh transaksi, dan hasil tanpa opsi tidak berubah.
- [x] 1.3 Tambah fungsi murni `susunRingkasanMingguan({ jobs, transaksi, hari })` yang mengelompokkan data per `user_id` dan mengembalikan baris siap upsert, termasuk `isi.periode` dan `isi.ringkas`. Test: dua pengguna dihitung terpisah, dan pengguna tanpa data dilewati.

## 2. Skema dan akses data

- [x] 2.1 Buat migrasi `20261221000000_ringkasan_mingguan_unik.sql` yang menghapus duplikat lalu membuat unique index `(user_id, minggu_mulai)`.
- [x] 2.2 Buat `lib/supabase/admin.ts` (`server-only`) berisi `supabaseAdmin()`. Pakai mock tanpa filter pengguna saat Supabase tidak aktif, dan lempar error yang jelas bila kunci kosong.
- [x] 2.3 Tambah `upsert(rows, { onConflict })` dan mode admin (tanpa filter `user_id`) di `lib/supabase/mock.ts`, beserta test kecil.
- [x] 2.4 Tambah `ringkasanMingguanTerakhir()` di `lib/data.ts`.
- [x] 2.6 Buat migrasi `20261222000000_izin_service_role_cron.sql` yang memberi `service_role` izin minimum untuk cron (ditemukan saat cron pertama di production gagal).
- [x] 2.5 Tambah `SUPABASE_SERVICE_ROLE_KEY=` dan `CRON_SECRET=` ke `.env.example`.

## 3. Route cron dan jadwal

- [x] 3.1 Tulis ulang `app/api/cron/mingguan/route.ts`:
  - 503 bila secret kosong, 401 bila token salah;
  - 3 query lewat `supabaseAdmin()`, lalu `susunRingkasanMingguan`, lalu satu `upsert`;
  - 500 dengan pesan spec bila kunci kosong;
  - `maxDuration = 60`;
  - respons `{ ok, minggu_mulai, jumlah_pengguna }`.
- [x] 3.2 Kecualikan `api/cron` dari `config.matcher` di `proxy.ts`.
- [x] 3.3 Tambah blok `crons` dengan jadwal `0 18 * * 0` ke `vercel.json`.
- [x] 3.4 Test route dengan mock: 503, 401, sukses dengan dua pengguna, dan dua kali jalan tetap satu baris.

## 4. Beranda

- [x] 4.1 Tambah `KartuRingkasanMingguan` di `app/page.tsx` dengan judul "Ringkasan minggu lalu", periode, dan empat angka rupiah. Kartu tidak dirender bila belum ada data.
- [x] 4.2 Verifikasi di viewport HP 375 px dan desktop: kartu tampil setelah cron lokal dijalankan, dan tidak tampil bila tabel kosong.

## 5. Deploy (pemilik proyek)

- [x] 5.1 Pemilik proyek mengisi `SUPABASE_SERVICE_ROLE_KEY` di Vercel (Production), menerapkan migrasi 2.1 ke Supabase, lalu redeploy. Agen tidak memasukkan kunci.
- [x] 5.2 Setelah deploy, panggil cron sekali dengan `CRON_SECRET` (oleh pemilik proyek atau lewat tombol Run di Vercel → Settings → Cron Jobs). Pastikan setiap pengguna yang punya data mendapat satu baris, tidak ada pengguna anonim baru, dan kartu muncul di Beranda.

## 6. Definition of Done

- [x] 6.1 `npm run lint`, `npm run typecheck`, dan `npm test` hijau.
- [ ] 6.2 Semua scenario di `specs/ringkasan-mingguan/spec.md` terbukti oleh test atau verifikasi manual, dan buktinya dicatat.
- [x] 6.3 Tampilan diuji di viewport HP.
- [x] 6.4 Tidak ada secret di diff, dan `SUPABASE_SERVICE_ROLE_KEY` tidak muncul di bundle client (`grep` di `.next/static`).
- [x] 6.5 `npx @fission-ai/openspec validate tambah-ringkasan-mingguan --strict` lolos.
- [x] 6.6 Semua teks UI dalam Bahasa Indonesia, dan kolom Status di `docs/roadmap.md` diperbarui.
