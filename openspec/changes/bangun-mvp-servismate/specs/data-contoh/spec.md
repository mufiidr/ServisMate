# Spec Delta

## Purpose

Memastikan juri dan tim bisa langsung mencoba ServisMate dengan struk contoh yang pasti terbaca serta data pekerjaan dan transaksi yang realistis.

## ADDED Requirements

### Requirement: Struk contoh
Sistem SHALL menyediakan tombol "Coba Pakai Struk Contoh" yang mengirim gambar struk Toko Jaya Elektronik bawaan aplikasi ke alur foto struk yang sama.

#### Scenario: Pakai struk contoh
- **WHEN** pengguna menekan "Coba Pakai Struk Contoh" dan agen AI aktif
- **THEN** struk contoh diproses agen seperti foto biasa

### Requirement: Isi Data Contoh
Sistem SHALL menyediakan tombol "Isi Data Contoh" yang membuat pekerjaan fiktif (Servis TV Bu Rina, Servis Kulkas Pak Budi yang selesai 5 hari lalu dan belum dibayar, Servis HP Andi yang bermargin tipis) beserta transaksinya. Sistem MUST tidak menduplikasi data bila pengguna sudah punya pekerjaan.

#### Scenario: Akun kosong
- **WHEN** pengguna tanpa pekerjaan menekan "Isi Data Contoh"
- **THEN** tiga pekerjaan contoh dan transaksinya muncul, dan Beranda menampilkan peringatan piutang serta margin tipis

#### Scenario: Sudah ada data
- **WHEN** pengguna yang sudah punya pekerjaan menekan "Isi Data Contoh"
- **THEN** sistem tidak menambah data dan menampilkan "Data contoh hanya bisa diisi saat belum ada pekerjaan."
