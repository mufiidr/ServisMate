# Design

## Context

Kondisi saat ini:

- **Sesi:** ServisMate memakai sesi anonim Supabase. `proxy.ts` memanggil `signInAnonymously()` untuk permintaan halaman yang belum punya sesi, dan `denganPengguna()` di `lib/supabase/server.ts` melakukan hal yang sama sebagai cadangan. Semua fungsi di `lib/data.ts` memakai sesi itu, dan RLS policy `pemilik` (`user_id = auth.uid()`) membatasi setiap tabel.
- **Route cron:** `app/api/cron/mingguan/route.ts` memakai `semuaPekerjaan()` dan `transaksiRingkas()`, jadi hanya bisa melihat data dari sesi pemanggil. Vercel Cron tidak membawa sesi, sehingga hasilnya selalu milik pengguna anonim baru yang kosong.
- **Mode lokal:** tanpa env Supabase, aplikasi memakai store memori di `lib/supabase/mock.ts`. Store ini punya `insert`, `update`, dan `delete`, tetapi belum punya `upsert`.
- **Tabel:** `weekly_summaries` sudah ada (migrasi `20261214000000_fitur_lengkap.sql`), lengkap dengan RLS `pemilik` dan grant ke `authenticated`. Belum ada unique constraint.
- **Hosting:** Vercel Hobby, function di region `sin1`. Paket Hobby membatasi cron maksimal sekali sehari, dan waktu jalannya bisa meleset di dalam jam yang dijadwalkan.

## Goals / Non-Goals

**Goals:**
- Cron menghasilkan ringkasan yang benar untuk setiap pengguna yang punya data, dengan rumus yang sama seperti Beranda.
- Route tertutup rapat: fail closed tanpa `CRON_SECRET` dan tanpa efek samping pada sesi.
- Satu baris per pengguna per minggu.
- Teknisi melihat ringkasan minggu lalu di Beranda.

**Non-Goals:**
- Login atau akun permanen, notifikasi, riwayat ringkasan, dan teks ringkasan buatan AI.
- Membersihkan akun anonim tanpa data.

## Decisions

### 1. Client service role khusus cron (`lib/supabase/admin.ts`)

Modul baru `server-only` mengekspor `supabaseAdmin()`. Fungsi ini memanggil `createClient(urlServer(), process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })` dari `@supabase/supabase-js`, yang sudah terpasang. Client ini melewati RLS, sehingga route bisa membaca data semua pengguna dalam satu panggilan.

- Service role melewati RLS, tetapi tetap butuh izin tabel. Proyek ini hanya memberi izin ke `authenticated`, jadi migrasi `20261222000000_izin_service_role_cron.sql` memberi `service_role` izin baca `jobs` dan `transactions`, serta baca/tulis `weekly_summaries`. Kekurangan ini baru ketahuan saat cron pertama di production gagal dengan `permission denied for table jobs`; mock store tidak meniru izin tabel.
- Bila Supabase tidak aktif (mode lokal), `supabaseAdmin()` mengembalikan mock tanpa filter pengguna. Untuk itu mock perlu mode "admin" yang tidak menambahkan filter `user_id`.
- Bila Supabase aktif tetapi kunci kosong, fungsi ini melempar error. Route memetakannya ke 500 `SUPABASE_SERVICE_ROLE_KEY belum diisi.`

*Alternatif yang ditolak:*
- **Fungsi Postgres `security definer` dipanggil lewat RPC dengan kunci publik.** Tetap butuh cara mengamankan pemanggil, dan rumus keuangan akan pindah ke SQL sehingga terpisah dari `lib/domain`.
- **Menyimpan daftar pengguna dan login sebagai masing-masing pengguna.** Tidak mungkin dilakukan dengan sesi anonim.

### 2. Tiga query, lalu dikelompokkan di memori

Route membaca `jobs` dan `transactions` milik semua pengguna (kolom yang sama dengan `transaksiRingkas()` ditambah `user_id`), lalu mengelompokkannya per `user_id` di memori. Untuk setiap pengguna, route memanggil fungsi domain dan menulis hasil semua pengguna dengan satu `upsert` berisi array. Jadi jumlah panggilan ke database tetap 3, berapa pun banyak penggunanya. Ini penting karena function berada di `sin1` sementara database di `ap-northeast-1`, sehingga setiap panggilan memakan waktu sekitar 70 ms.

- Daftar pengguna = gabungan `user_id` dari `jobs` dan `transactions`, sehingga pengguna tanpa data otomatis terlewat.
- `shortcut: semua baris dimuat sekaligus; ganti dengan paginasi per pengguna bila total baris melewati puluhan ribu.`
- `maxDuration` route ditetapkan 60 detik.

### 3. Rentang tanggal di `ringkasKeuangan`

`ringkasKeuangan` di `lib/domain/ringkasan.ts` mendapat opsi `rentang?: { dari: string; sampai: string }` di samping `bulan`. Opsi ini menyaring arus kas dengan `dari <= tanggal <= sampai`. Piutang dan utang tetap dihitung dari seluruh transaksi, sama seperti opsi `bulan`.

Dengan begitu Beranda, Asisten AI, ekspor laporan, dan cron memakai satu sumber angka:

| Kolom ringkasan | Sumber di `ringkasKeuangan` |
|---|---|
| `pendapatan` | `pemasukan` |
| `pengeluaran` | `pengeluaranUsaha` |
| `untung` | `labaKas` |
| `piutang` | `piutang` |
| `isi.ringkas` | memakai juga `diambilPribadi` |

### 4. Periode: minggu lalu Senin s.d. Minggu

Fungsi murni baru `mingguLalu(hari: string): { mulai, akhir }` di `lib/domain/ringkasan.ts`. Fungsi ini mencari Senin minggu berjalan dari `hari` (hasil `hariIni()`, sudah dalam zona Asia/Jakarta), lalu mundur 7 hari. `akhir` adalah `mulai + 6`.

Jadwal `0 18 * * 0` (Minggu 18.00 UTC, Senin 01.00 WIB) menjamin minggu yang baru berakhir sudah lengkap. Pemanggilan manual di hari lain tetap menghasilkan minggu lalu yang sama.

### 5. Idempoten lewat unique index dan upsert

Migrasi baru `supabase/migrations/20261221000000_ringkasan_mingguan_unik.sql`:

```sql
-- Sisakan baris terbaru bila ada duplikat lama, lalu kunci satu baris per pengguna per minggu.
delete from public.weekly_summaries w
using public.weekly_summaries n
where w.user_id = n.user_id and w.minggu_mulai = n.minggu_mulai and w.created_at < n.created_at;

create unique index if not exists weekly_summaries_user_minggu
  on public.weekly_summaries (user_id, minggu_mulai);
```

Route memanggil `upsert(rows, { onConflict: "user_id,minggu_mulai" })` dengan `user_id` diisi eksplisit, karena default `auth.uid()` bernilai null untuk service role. RLS dan grant yang sudah ada tidak berubah: pengguna tetap hanya bisa membaca barisnya sendiri. Mock mendapat method `upsert` sederhana yang mencocokkan kolom `onConflict`.

### 6. Pengamanan route dan proxy

- **Pemeriksaan secret:** route lebih dulu memeriksa `CRON_SECRET`. Bila kosong, route mengembalikan 503 `CRON_SECRET belum diisi.`; bila header tidak cocok, 401 `Tidak diizinkan.`. Kedua pemeriksaan ini berjalan sebelum ada akses data apa pun.
- **Proxy:** `config.matcher` di `proxy.ts` ditambah pengecualian `api/cron`, sehingga proxy tidak menyentuh sesi untuk path itu.
- **Mode lokal:** saat dev lokal tanpa `CRON_SECRET`, route juga menolak dengan 503. Untuk mencoba cron secara lokal, isi `CRON_SECRET` di `.env.local`, lalu panggil dengan `curl -H "authorization: Bearer <secret>"`.

### 7. Kartu "Ringkasan minggu lalu" di Beranda

Fungsi baru `ringkasanMingguanTerakhir()` di `lib/data.ts` memakai client sesi biasa (RLS) untuk mengambil `weekly_summaries` urut `minggu_mulai desc`, limit 1, `maybeSingle`. `IsiBeranda` menambahkannya ke `Promise.all` yang sudah ada, lalu merender komponen kecil `KartuRingkasanMingguan` di dalam `app/page.tsx`, mengikuti gaya `kartu` yang dipakai kartu lain.

- Isi kartu: judul, periode (`tanggalId(mulai)` s.d. `tanggalId(akhir)`), dan empat baris angka dengan `rupiah()`.
- Bila hasilnya null, kartu tidak dirender.
- Letak kartu: dirender sekali, tepat di bawah kartu saldo (dan kartu "Belum dibayar" pada HP), selebar konten di semua ukuran layar. Menaruhnya di kolom kanan desktop berarti menduplikasinya di tiga cabang tata letak Beranda, jadi tidak dipilih. Pada desktop, empat angkanya tampil dalam satu baris (`sm:grid-cols-4`).

## Risks / Trade-offs

- **Service role key bocor berarti seluruh data terbuka.** Mitigasi:
  - Kunci hanya diimpor dari `lib/supabase/admin.ts` yang bertanda `server-only`, tanpa awalan `NEXT_PUBLIC_`.
  - Satu-satunya pemakai adalah route cron yang dijaga `CRON_SECRET`.
  - Task verifikasi memeriksa bundle client.
- **Kunci harus diisi manual di Vercel.** Agen tidak boleh memasukkan kunci. Sampai kunci diisi, cron mengembalikan 500 tanpa menulis apa pun, jadi tetap aman.
- **Ringkasan bernilai Rp0 untuk pengguna yang tidak aktif minggu itu.** Baris tetap ditulis karena piutang bisa saja bukan nol. Ini diterima; kartu tetap jujur menampilkan Rp0.
- **Jumlah data membesar.** Lihat `shortcut` di keputusan 2. Untuk skala lomba, hanya puluhan pengguna, cara ini aman.
- **Hobby cron bisa meleset sampai sekitar 1 jam.** Ini tidak masalah, karena periode dihitung dari tanggal WIB dan cron jalan pukul 01.00 WIB, sehingga masih di hari Senin.
