# Proposal

## Why

ServisMate memakai sesi anonim supaya teknisi bisa langsung mencatat tanpa login. Masalahnya, sesi anonim hanya hidup di cookie. Kalau cookie hilang (cache dibersihkan, browser atau HP ganti, HP rusak), seluruh riwayat pekerjaan dan uang ikut tidak bisa dibuka. Data juga tidak bisa dibuka di perangkat kedua. Risiko ini sudah diterima di `bangun-mvp-servismate/design.md` dengan catatan "tautkan ke email di change berikutnya". Untuk aplikasi pembukuan, kehilangan data adalah kegagalan paling mahal.

## What Changes

- Sesi anonim **tetap menjadi bawaan**. Tidak ada layar login di awal, dan alur kunjungan pertama tidak berubah.
- Halaman **Atur** mendapat kartu **"Amankan data kamu"** dengan tombol **"Tautkan akun Google"**. Menautkan akun mengubah pengguna anonim menjadi pengguna permanen **dengan ID yang sama**, sehingga semua data lama tetap miliknya tanpa migrasi data.
- Kartu yang sama punya tautan **"Sudah punya akun? Masuk dengan Google"** untuk membuka data lama di perangkat baru. Sebelum masuk, pengguna diperingatkan bahwa catatan anonim di perangkat ini akan ditinggalkan.
- Kalau akun Google itu sudah tertaut ke data lain, sistem menampilkan pesan yang jelas dan menawarkan "Masuk dengan Google", bukan error teknis.
- Setelah tertaut, kartu menampilkan "Data kamu tersimpan di akun <email>".
- Kartu disembunyikan saat aplikasi berjalan tanpa Supabase (mode penyimpanan lokal), karena di mode itu tidak ada akun sungguhan.
- Route baru `/auth/callback` untuk menyelesaikan alur OAuth.

Kode fitur: tidak ada di daftar KF proposal teknis V4. Change ini adalah pendukung keandalan data untuk P5 (untung per pekerjaan hanya berguna kalau riwayatnya tidak hilang). Prioritas: **Nilai plus** (roadmap no. 21).

Aturan otonomi agen Yakin/Ragu/Berisiko tidak berlaku. Change ini tidak menyentuh agen AI dan tidak menulis transaksi.

### Di luar cakupan

- Login dengan email, magic link, atau nomor HP.
- Tombol "Keluar" dan pengelolaan banyak akun di satu perangkat.
- Menggabungkan data anonim perangkat baru ke akun lama. Data itu hanya ditinggalkan, dengan peringatan.
- Pengingat di Beranda untuk menautkan akun.
- Menghapus akun dan pengguna anonim lama yang tidak terpakai.
- Mengubah layar kunjungan pertama atau mewajibkan login.

## Capabilities

### New Capabilities
- `akun-pengguna`: penautan sesi anonim ke akun Google secara opsional, masuk ke akun yang sudah ada di perangkat lain, dan tampilan status akun di halaman Atur.

### Modified Capabilities
<!-- Belum ada spec utama di openspec/specs/. Perilaku sesi anonim (bangun-mvp-servismate) tidak berubah. -->

## Impact

- **Kode:**
  - `components/panel-akun.tsx`: baru, kartu "Amankan data kamu" (client component).
  - `app/atur/page.tsx`: render kartu akun di atas `PasangPwa`.
  - `app/auth/callback/route.ts`: baru, tukar kode OAuth menjadi sesi lalu redirect.
  - `lib/data.ts` atau `lib/supabase/server.ts`: fungsi kecil yang membaca status akun (`is_anonymous`, email) dari klaim sesi.
- **Skema:** tidak ada migrasi. ID pengguna tidak berubah, jadi RLS `auth.uid()` tetap berlaku.
- **Konfigurasi (pemilik proyek, di dashboard Supabase dan Google Cloud):**
  - Aktifkan *Manual linking* di Supabase Auth.
  - Aktifkan provider Google dengan OAuth client gratis dari Google Cloud.
  - Tambahkan `<domain>/auth/callback` ke daftar Redirect URL.
- **Dependensi:** tidak ada yang baru. `@supabase/ssr` dan `@supabase/supabase-js` sudah terpasang.
- **Keamanan:** tidak ada secret baru di kode. Client secret Google hanya disimpan di dashboard Supabase.
