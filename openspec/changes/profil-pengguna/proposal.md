## Why

Akun username + password (change `tautkan-akun-opsional`) sudah berhasil dibuat di production. Pemilik proyek ingin aplikasi terasa seperti aplikasi dengan autentikasi pada umumnya: pengguna tetap boleh memakai aplikasi tanpa login, tetapi pengguna yang sudah punya akun punya **halaman profil** untuk melengkapi biodata, menambahkan email, dan mengelola keamanan akunnya. Email tidak diminta saat register, tetapi boleh ditambahkan kemudian dan dipakai untuk login setelah diverifikasi.

## What Changes

- Halaman `/akun` bagi pengguna yang sudah masuk menjadi **halaman profil**: foto, nama, username, biodata, email, ganti username, ganti password, dan Keluar. Pengguna anonim tetap melihat form "Buat akun" / "Masuk" seperti sekarang.
- **Biodata opsional**: nama lengkap, nama usaha/bengkel, no. HP/WhatsApp, dan alamat usaha, disimpan di tabel baru `profiles`.
- **Email opsional dengan verifikasi**: pengguna mengisi email di profil, Supabase mengirim link konfirmasi, dan email baru aktif setelah link diklik. Satu email hanya untuk satu akun.
- **Masuk dengan username atau email**: isian "Username atau email" di form Masuk. Email hanya bisa dipakai bila sudah terverifikasi.
- **Ganti username** (selama belum dipakai akun lain) dan **ganti password** (wajib isi password lama).
- **Foto profil**: unggah dari galeri/kamera, dikompres di browser, disimpan di bucket Storage privat `avatar`.
- Register **tetap tanpa email**. Pembuatan akun pindah ke API admin Supabase (service role, hanya di server) supaya setelan *Confirm email* bisa dinyalakan lagi untuk verifikasi email asli.
- **BREAKING (setelan Supabase)**: pemilik proyek menyalakan lagi *Confirm email*, mematikan *Secure email change*, memasang SMTP sendiri, dan menambahkan URL konfirmasi ke daftar Redirect URL.

## Agent Autonomy Impact

Tidak berlaku. Change ini tidak menyentuh agen AI, tidak menulis transaksi, dan tidak mengubah aturan Yakin/Ragu/Berisiko.

## Capabilities

### New Capabilities

- `profil-pengguna`: halaman profil, biodata opsional, email opsional terverifikasi, masuk dengan username atau email, ganti username, ganti password, dan foto profil.

### Modified Capabilities

- (tidak ada di `openspec/specs/`) Change ini dibangun di atas `tautkan-akun-opsional` yang belum diarsipkan. Change itu harus diarsipkan lebih dulu; perilaku yang berubah dari change itu (form Masuk menerima email, username dibaca dari tabel `profiles`) ditulis sebagai requirement baru di `profil-pengguna`.

## Impact

- **Database**: migrasi baru `profiles` (RLS pemilik), bucket Storage `avatar` + policy, backfill profil untuk akun yang sudah ada, dan izin baca `profiles` untuk `service_role`.
- **Server**: `app/akun/aksi-profil.ts` (biodata, email, username, password, foto), revisi `app/atur/aksi-akun.ts` (daftar via admin, masuk via username atau email), route `app/auth/konfirmasi/route.ts`, dan `statusAkun()` membaca `profiles`.
- **UI**: `app/akun/page.tsx`, komponen profil baru, form Masuk "Username atau email".
- **Service role**: pemakaiannya diperluas dari cron ke aksi akun di server (daftar, cari email dari username, ganti username). Kunci tetap hanya di server.
- **Setelan Supabase dan env**: SMTP sendiri (mis. Resend gratis) karena SMTP bawaan Supabase hanya beberapa email per jam; `SUPABASE_SERVICE_ROLE_KEY` wajib ada di Vercel production.
