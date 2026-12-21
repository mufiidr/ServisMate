# Spec Delta

## Purpose

Memberi teknisi cara opsional untuk mengamankan data sesi anonim ke akun Google, supaya riwayat pekerjaan dan uang tidak hilang saat cookie terhapus dan bisa dibuka lagi di perangkat lain.

## ADDED Requirements

### Requirement: Sesi anonim tetap bawaan
Sistem SHALL tetap membuka aplikasi dengan sesi anonim tanpa meminta login. Penautan akun MUST bersifat opsional dan tidak menghalangi fitur apa pun.

#### Scenario: Pengguna tidak menautkan akun
- **WHEN** pengguna anonim memakai semua halaman tanpa pernah menautkan akun
- **THEN** semua fitur berjalan seperti sebelumnya dan tidak ada layar login yang muncul

### Requirement: Kartu amankan data di halaman Atur
Sistem SHALL menampilkan kartu berjudul "Amankan data kamu" di halaman Atur bagi pengguna anonim, berisi teks "Data kamu saat ini hanya tersimpan di HP ini. Tautkan ke akun Google supaya tidak hilang dan bisa dibuka di HP lain.", tombol "Tautkan akun Google", dan tautan "Sudah punya akun? Masuk dengan Google".

#### Scenario: Pengguna anonim membuka Atur
- **WHEN** pengguna anonim membuka halaman Atur
- **THEN** kartu "Amankan data kamu" tampil dengan tombol "Tautkan akun Google"

### Requirement: Menautkan akun mempertahankan data
Sistem SHALL mengubah pengguna anonim menjadi pengguna permanen saat ia menautkan akun Google. Sistem MUST mempertahankan ID pengguna yang sama, sehingga semua pekerjaan, transaksi, aturan, dan stok tetap miliknya.

#### Scenario: Tautkan berhasil
- **GIVEN** pengguna anonim punya 3 pekerjaan dan transaksi Rp85.000
- **WHEN** ia menekan "Tautkan akun Google" dan menyetujui di halaman Google
- **THEN** ia kembali ke halaman Atur, kartu menampilkan "Data kamu tersimpan di akun andi@gmail.com", dan 3 pekerjaan serta transaksi Rp85.000 tetap tampil

#### Scenario: Data terbuka lagi setelah cookie hilang
- **GIVEN** pengguna sudah menautkan akun Google
- **WHEN** cookie perangkat dihapus lalu ia menekan "Masuk dengan Google" dengan akun yang sama
- **THEN** semua data lamanya tampil kembali

### Requirement: Masuk ke akun yang sudah ada
Sistem SHALL menyediakan "Masuk dengan Google" bagi pengguna anonim untuk membuka data akun yang sudah tertaut. Sebelum berpindah, sistem MUST meminta konfirmasi dengan teks "Catatan yang dibuat di HP ini sebelum masuk tidak akan ikut pindah. Lanjutkan?" dan tombol "Lanjut masuk" serta "Batal".

#### Scenario: Masuk di perangkat baru
- **GIVEN** pengguna punya akun tertaut berisi 3 pekerjaan, dan perangkat baru punya sesi anonim kosong
- **WHEN** ia menekan "Sudah punya akun? Masuk dengan Google", lalu "Lanjut masuk", lalu menyetujui di Google
- **THEN** ia melihat 3 pekerjaan miliknya

#### Scenario: Batal masuk
- **WHEN** pengguna menekan "Batal" pada konfirmasi masuk
- **THEN** sesi anonim di perangkat ini tetap dipakai dan tidak ada yang berubah

### Requirement: Akun Google sudah dipakai
Sistem SHALL menampilkan pesan "Akun Google ini sudah tersimpan dengan data lain. Pakai \"Masuk dengan Google\" untuk membukanya." saat pengguna mencoba menautkan akun Google yang sudah tertaut ke pengguna lain. Sistem MUST NOT menampilkan pesan error teknis dan MUST NOT mengubah data apa pun.

#### Scenario: Tautkan akun yang sudah dipakai
- **GIVEN** akun Google andi@gmail.com sudah tertaut ke pengguna lain
- **WHEN** pengguna anonim mencoba menautkan andi@gmail.com
- **THEN** pesan "Akun Google ini sudah tersimpan dengan data lain. Pakai \"Masuk dengan Google\" untuk membukanya." tampil dan sesi anonimnya tetap aktif

### Requirement: Gagal atau dibatalkan di Google
Sistem SHALL membawa pengguna kembali ke halaman Atur dengan pesan "Gagal menautkan akun. Coba lagi." bila alur Google dibatalkan atau gagal, dan MUST mempertahankan sesi anonim yang ada.

#### Scenario: Pengguna membatalkan di halaman Google
- **WHEN** pengguna menekan batal di halaman persetujuan Google
- **THEN** ia kembali ke halaman Atur, melihat "Gagal menautkan akun. Coba lagi.", dan datanya tidak berubah

### Requirement: Kartu disembunyikan tanpa Supabase
Sistem MUST NOT menampilkan kartu akun saat aplikasi berjalan dengan penyimpanan lokal tanpa Supabase, karena di mode itu tidak ada akun sungguhan.

#### Scenario: Mode penyimpanan lokal
- **WHEN** aplikasi berjalan tanpa env Supabase dan pengguna membuka halaman Atur
- **THEN** kartu "Amankan data kamu" tidak tampil dan bagian lain halaman Atur tetap tampil
