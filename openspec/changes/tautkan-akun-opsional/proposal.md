# Proposal

## Why

ServisMate memakai sesi anonim supaya teknisi bisa langsung mencatat tanpa login. Masalahnya, sesi anonim hanya hidup di cookie. Kalau cookie hilang (cache dibersihkan, browser atau HP ganti, HP rusak), seluruh riwayat pekerjaan dan uang ikut tidak bisa dibuka. Data juga tidak bisa dibuka di perangkat kedua. Risiko ini sudah diterima di `bangun-mvp-servismate/design.md` dengan catatan "tautkan ke akun di change berikutnya". Untuk aplikasi pembukuan, kehilangan data adalah kegagalan paling mahal.

Versi pertama change ini memakai akun Google. Pemilik proyek memutuskan menggantinya dengan **akun username + password yang disimpan di database Supabase proyek sendiri**. Dengan begitu tidak perlu setup OAuth Google, tidak perlu email, dan teknisi cukup mengingat satu nama dan satu password.

## What Changes

- Sesi anonim **tetap menjadi bawaan**. Aplikasi tetap bisa dipakai tanpa akun, dan setiap ajakan bisa ditutup.
- Halaman baru **`/akun`**, dibuka dari ikon akun di header (HP) dan menu samping (desktop), berisi form **"Buat akun"** (username + password). Membuat akun mengubah pengguna anonim menjadi pengguna permanen **dengan ID yang sama**, sehingga semua data lama tetap miliknya tanpa migrasi data.
- Halaman yang sama punya tautan **"Sudah punya akun? Masuk"** untuk membuka data lama di perangkat baru. Sebelum masuk, pengguna diperingatkan bahwa catatan anonim di perangkat ini akan ditinggalkan.
- Setelah punya akun, halaman Akun menampilkan "Masuk sebagai <username>" dan tombol **"Keluar"** dengan konfirmasi. Setelah keluar, perangkat kembali ke sesi anonim baru yang kosong.
- **Beranda**, hanya bagi pengguna anonim: banner **"Data kamu belum aman"** ke `/akun`, dan **popup ajakan register** yang muncul sekali per sesi browser dengan tombol "Buat akun sekarang" dan "Nanti saja".
- Halaman **Atur** tidak lagi menampilkan form akun (keputusan pemilik proyek: ajakan muncul saat memang belum punya akun, bukan menetap di Atur).
- Akun disimpan di Supabase Auth (tabel `auth.users` di database proyek). Password di-hash oleh Supabase, bukan oleh kode aplikasi.
- Ajakan disembunyikan saat aplikasi berjalan tanpa Supabase (mode penyimpanan lokal), karena di mode itu tidak ada akun sungguhan.
- **Dihapus** dari versi sebelumnya: tombol dan Server Action Google, serta route `/auth/callback`.

Kode fitur: tidak ada di daftar KF proposal teknis V4. Change ini adalah pendukung keandalan data untuk P5 (untung per pekerjaan hanya berguna kalau riwayatnya tidak hilang). Prioritas: **Nilai plus** (roadmap no. 21).

Aturan otonomi agen Yakin/Ragu/Berisiko tidak berlaku. Change ini tidak menyentuh agen AI dan tidak menulis transaksi.

### Di luar cakupan

- Login dengan Google, email asli, atau nomor HP/OTP.
- Lupa password atau reset password oleh pengguna sendiri. Pemilik proyek bisa mengatur ulang password lewat dashboard Supabase.
- Ganti username atau ganti password dari aplikasi.
- Menggabungkan data anonim perangkat baru ke akun lama. Data itu hanya ditinggalkan, dengan peringatan.
- Pengingat di Beranda untuk membuat akun.
- Menghapus akun dan pengguna anonim lama yang tidak terpakai.
- Mengubah layar kunjungan pertama atau mewajibkan login.

## Capabilities

### New Capabilities
- `akun-pengguna`: pembuatan akun username + password secara opsional dari sesi anonim, masuk ke akun yang sudah ada di perangkat lain, keluar, dan tampilan status akun di halaman Atur.

### Modified Capabilities
<!-- Belum ada spec utama di openspec/specs/. Perilaku sesi anonim (bangun-mvp-servismate) tidak berubah. -->

## Impact

- **Kode:**
  - `app/atur/aksi-akun.ts`: ditulis ulang menjadi Server Action `daftarAkun`, `masukAkun`, `keluarAkun`.
  - `components/panel-akun.tsx`: diubah menjadi form buat akun, form masuk, dan tombol keluar.
  - `lib/data.ts`: `statusAkun()` mengembalikan username, bukan email Google.
  - `lib/domain/akun.ts`: baru, validasi username/password dan pemetaan username ke email internal.
  - `app/auth/callback/`: dihapus beserta test-nya.
- **Skema:** tidak ada migrasi. ID pengguna tidak berubah, jadi RLS `auth.uid()` tetap berlaku.
- **Konfigurasi (pemilik proyek, di dashboard Supabase):** provider *Email* aktif dan **Confirm email dimatikan**. Setelan Google dan Redirect URL tidak dibutuhkan.
- **Dependensi:** tidak ada yang baru. `zod` dan `@supabase/ssr` sudah terpasang.
- **Keamanan:** password hanya dikirim ke Supabase Auth lewat Server Action dan tidak pernah disimpan atau dicatat oleh aplikasi. Supabase Auth membatasi percobaan masuk berulang.
