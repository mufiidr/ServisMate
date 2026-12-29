# Spec Delta

## Purpose

Memberi setiap perangkat ruang data pribadi tanpa login, navigasi yang sama di semua halaman, dan aplikasi yang bisa dipasang di HP, tablet, dan laptop sebagai PWA.

## ADDED Requirements

### Requirement: Sesi anonim otomatis
Sistem SHALL membuat sesi pengguna anonim secara otomatis pada kunjungan pertama, tanpa formulir login. Sistem MUST membatasi semua data pada pemiliknya lewat Row Level Security.

#### Scenario: Kunjungan pertama
- **WHEN** perangkat tanpa sesi membuka halaman mana pun
- **THEN** sistem membuat sesi anonim dan menampilkan Beranda tanpa meminta login

#### Scenario: Data pengguna lain tidak terlihat
- **WHEN** pengguna A meminta data pekerjaan
- **THEN** sistem hanya mengembalikan pekerjaan milik pengguna A

### Requirement: Navigasi seragam
Sistem SHALL menampilkan navigasi bawah yang sama di semua halaman, berisi menu "Beranda", "Catat", "Pekerjaan", dan "Riwayat", dengan menu aktif ditandai.

#### Scenario: Pindah halaman
- **WHEN** pengguna membuka halaman Riwayat
- **THEN** navigasi bawah tetap berisi empat menu yang sama dan "Riwayat" ditandai aktif

### Requirement: Dapat dipasang sebagai PWA
Sistem SHALL menyediakan Web App Manifest dengan nama "ServisMate", warna tema `#10375C`, mode tampilan `standalone`, serta service worker yang menyajikan halaman offline saat jaringan tidak tersedia.

#### Scenario: Offline
- **WHEN** aplikasi yang pernah dibuka diakses lagi tanpa jaringan
- **THEN** pengguna melihat halaman "Kamu sedang offline", bukan halaman error browser

#### Scenario: Panduan pasang
- **WHEN** pengguna menekan "Panduan" pada kartu "Pasang ServisMate" di Pengaturan
- **THEN** halaman "Panduan Pasang ServisMate" terbuka berisi langkah untuk Android, iPhone/iPad, laptop, dan Mac, dengan tautan kembali ke Pengaturan

#### Scenario: Pasang langsung
- **WHEN** browser menawarkan pemasangan
- **THEN** kartu juga menampilkan tombol "Pasang" yang membuka dialog pasang milik browser
