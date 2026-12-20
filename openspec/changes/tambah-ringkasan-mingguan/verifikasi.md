# Verifikasi: tambah-ringkasan-mingguan

Tanggal: 19 Desember 2026. Lingkungan: lokal (mode mock store, tanpa env Supabase) dan build production.

## Bukti per scenario

| Requirement | Scenario | Bukti | Status |
|---|---|---|---|
| CRON_SECRET | Token salah ditolak | `route.test.ts` "401 untuk token salah"; curl lokal tanpa token dan dengan `Bearer salah` → 401 `{"error":"Tidak diizinkan."}` | ✅ |
| CRON_SECRET | Secret belum diisi | `route.test.ts` "503 tanpa menulis apa pun bila CRON_SECRET kosong" | ✅ |
| Tanpa sesi anonim | Cron dipanggil tanpa cookie | curl lokal: respons 401 dan 200 tanpa header `Set-Cookie`; `proxy.ts` mengecualikan `api/cron`. Jumlah pengguna Supabase Auth baru bisa dicek di production (task 5.2). | 🟨 sebagian |
| Per pengguna | Dua pengguna dihitung terpisah | `ringkasan.test.ts` "menghitung tiap pengguna terpisah…"; `route.test.ts` dengan pengguna A dan B | ✅ |
| Per pengguna | Pengguna tanpa data dilewati | `susunRingkasanMingguan` hanya memakai `user_id` dari jobs dan transaksi; test memeriksa jumlah baris = 2 | ✅ |
| Rumus Beranda | Draf dan Ambil Pribadi tidak dihitung | `ringkasan.test.ts` (pengeluaran 100.000, `diambil pribadi Rp50.000`) | ✅ |
| Periode | Cron hari Senin / tengah minggu | `ringkasan.test.ts` `mingguLalu` untuk Senin, Kamis, Minggu, pergantian tahun; `route.test.ts` pada Senin 21 Des 01.00 WIB → `minggu_mulai` 2026-12-14 | ✅ |
| Idempoten | Cron dijalankan dua kali | `route.test.ts`: jalan dua kali, transaksi Rp85.000 ditambah di antaranya → tetap 2 baris, pendapatan A 585.000; `mock.test.ts` upsert; migrasi `20261221000000_ringkasan_mingguan_unik.sql` | ✅ (migrasi belum diterapkan ke Supabase) |
| Jadwal | Konfigurasi jadwal | `vercel.json` berisi `{ "path": "/api/cron/mingguan", "schedule": "0 18 * * 0" }` | ✅ |
| Kunci server | Kunci service role kosong | `route.test.ts` "500 tanpa menulis apa pun bila Supabase aktif tetapi kunci service role kosong" | ✅ |
| Kunci server | Kunci tidak ikut ke browser | `next build`, lalu `grep -rl "SERVICE_ROLE\|service_role" .next/static` → 0 dari 19 file JS client; `lib/supabase/admin.ts` memakai `server-only` | ✅ |
| Beranda | Ringkasan ada | Browser lokal 375 px dan 1024 px: kartu "Ringkasan minggu lalu", "7 Des 2026 s.d. 13 Des 2026", Pendapatan Rp250.000, Pengeluaran Rp185.000, Untung Rp65.000, Piutang Rp360.000 (sama dengan kartu Belum Dibayar); tanpa overflow | ✅ |
| Beranda | Belum ada ringkasan | Browser lokal sebelum cron dijalankan: kartu tidak ada, Beranda lain tampil normal | ✅ |

## Pemeriksaan DoD

- `npm run lint`, `npm run typecheck`: bersih.
- `npm test`: 115 test lolos.
- `openspec validate tambah-ringkasan-mingguan --strict`: valid.
- Diff tidak memuat secret. `.env.local` dengan `CRON_SECRET` uji hanya dipakai sementara untuk verifikasi lokal, lalu dihapus.

## Belum diverifikasi

- Perilaku dengan Supabase sungguhan: menunggu kunci service role diisi dan migrasi diterapkan (task 5.1–5.2).
- Apakah Vercel menerima dan menjalankan jadwal mingguan di paket Hobby.

## Verifikasi production (19 Desember 2026)

- Kunci service role diisi dan migrasi `20261221000000` diterapkan oleh pemilik proyek; index `weekly_summaries_user_minggu` ada.
- Run pertama lewat Vercel Cron gagal 500 `permission denied for table jobs`: `service_role` hanya punya izin REFERENCES, TRIGGER, TRUNCATE. Diperbaiki dengan migrasi `20261222000000_izin_service_role_cron.sql` (dijalankan di SQL Editor dengan persetujuan pemilik).
- Run kedua: 200. `weekly_summaries` berisi 3 baris (satu per pengguna yang punya data, `minggu_mulai` 2026-12-07). Jumlah pengguna Auth tetap 59 sebelum dan sesudah, jadi cron tidak membuat sesi anonim.
- Semua angka Rp0, dan ini benar: tidak ada transaksi bertanggal 7–13 Des 2026 dan tidak ada pekerjaan berstatus selesai.
- Kartu Beranda di production belum dilihat langsung, karena membuka situs dari browser agen akan membuat pengguna anonim baru.
