# Proposal

## Why

Route `/api/cron/mingguan` sudah ada (KF-21), tetapi belum pernah menghasilkan ringkasan yang berguna. Pemeriksaan di production pada 19 Desember 2026 menemukan empat masalah:

- **Menghitung data pengguna yang salah.** Panggilan cron tidak membawa sesi siapa pun, sehingga route membuat pengguna anonim baru lalu menghitung data pengguna kosong itu. Hasilnya selalu Rp0.
- **Tidak terjadwal.** `vercel.json` tidak punya blok `crons`, jadi route tidak pernah jalan otomatis.
- **Terbuka bila `CRON_SECRET` kosong.** Siapa pun bisa memanggil URL-nya dan menambah baris ke database. `CRON_SECRET` sekarang sudah diisi di Vercel, tetapi kodenya tetap mengizinkan akses saat secret kosong.
- **Hasilnya tidak terlihat.** Tidak ada layar yang membaca `weekly_summaries`, dan setiap panggilan menambah baris baru walaupun minggunya sama.

## What Changes

- Cron menghitung ringkasan **untuk setiap pengguna yang punya data**. Untuk itu cron membaca data semua pengguna dengan client Supabase service role yang hanya ada di server. Cron tidak lagi membuat sesi anonim.
- Periode ringkasan adalah **minggu lalu, Senin s.d. Minggu** (zona WIB). Cara menghitungnya memakai fungsi domain yang sama dengan Beranda: draf tidak dihitung, Ambil Pribadi bukan pengeluaran usaha, dan piutang dihitung dari semua pekerjaan selesai.
- **Satu baris per pengguna per minggu.** Kalau cron dijalankan ulang untuk minggu yang sama, baris lama diperbarui, bukan ditambah.
- Route **menolak semua panggilan bila `CRON_SECRET` kosong** (fail closed), dan proxy tidak membuat sesi anonim untuk `/api/cron/*`.
- **Jadwal Vercel Cron** setiap Senin pukul 01.00 WIB ditambahkan di `vercel.json`.
- **Beranda menampilkan kartu "Ringkasan minggu lalu"** dari baris terbaru milik pengguna. Kartu disembunyikan bila belum ada ringkasan.
- **Env baru:** `SUPABASE_SERVICE_ROLE_KEY`, hanya di server.

Kode fitur: **KF-21** (ringkasan mingguan otomatis). Prioritas: **Bila sempat** (roadmap no. 20).

Aturan otonomi agen Yakin/Ragu/Berisiko tidak berlaku. Change ini tidak menyentuh agen AI dan tidak menulis transaksi.

### Di luar cakupan

- Fitur login atau akun permanen. Sesi anonim tetap dipakai.
- Notifikasi atau pengiriman ringkasan lewat WhatsApp atau email.
- Riwayat ringkasan minggu-minggu sebelumnya. Beranda hanya menampilkan yang terbaru.
- Ringkasan teks buatan AI. Kalimat ringkasan disusun dari templat tetap.
- Menghapus akun anonim lama yang tidak punya data.

## Capabilities

### New Capabilities
- `ringkasan-mingguan`: penyusunan ringkasan keuangan mingguan otomatis per pengguna oleh Vercel Cron, beserta pengamanannya dan tampilannya di Beranda.

### Modified Capabilities
<!-- Belum ada spec utama di openspec/specs/; tidak ada requirement lama yang berubah. -->

## Impact

- **Kode:**
  - `app/api/cron/mingguan/route.ts`: ditulis ulang.
  - `lib/supabase/admin.ts`: baru, berisi client service role.
  - `lib/domain/ringkasan.ts`: tambah opsi rentang tanggal.
  - `lib/data.ts`: tambah fungsi baca ringkasan terakhir.
  - `proxy.ts`: lewati `/api/cron`.
  - `app/page.tsx`: kartu ringkasan.
  - `lib/supabase/mock.ts`: dukungan upsert, bila belum ada.
- **Skema:** migrasi baru berisi unique index `(user_id, minggu_mulai)` pada `weekly_summaries`.
- **Konfigurasi:**
  - Blok `crons` di `vercel.json`.
  - `SUPABASE_SERVICE_ROLE_KEY` di `.env.example`. Kuncinya harus diisi sendiri oleh pemilik proyek di Vercel.
- **Dependensi:** tidak ada yang baru. `@supabase/supabase-js` sudah terpasang.
- **Keamanan:** service role key melewati RLS. Kunci ini hanya dipakai di route cron dan diimpor lewat modul `server-only`.
