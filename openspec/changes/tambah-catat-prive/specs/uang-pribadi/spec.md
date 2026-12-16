# Spec Delta

## Purpose

Memisahkan uang usaha yang diambil untuk keperluan pribadi dari biaya usaha, sehingga laba usaha dan uang yang dipakai sendiri sama-sama terlihat jelas.

## ADDED Requirements

### Requirement: Ambil pribadi tidak terkait pekerjaan
Transaksi berkategori "Ambil Pribadi" MUST tidak dikaitkan ke pekerjaan. Pilihan "Untuk pekerjaan" disembunyikan saat kategori ini dipilih, dan server menolak bila tetap dikirim.

#### Scenario: Pilihan pekerjaan disembunyikan
- **WHEN** pengguna memilih kategori "Ambil Pribadi" di Catat Cepat
- **THEN** pilihan "Untuk pekerjaan (opsional)" tidak ditampilkan

#### Scenario: Server menolak kaitan pekerjaan
- **WHEN** permintaan simpan transaksi "Ambil Pribadi" menyertakan pekerjaan
- **THEN** sistem menolak dan menampilkan "Ambil pribadi tidak bisa dikaitkan ke pekerjaan"

### Requirement: Ambil pribadi bukan biaya usaha
Sistem MUST tidak memasukkan transaksi "Ambil Pribadi" ke total pengeluaran usaha di ekspor laporan, Laporan Modal, ringkasan mingguan, dan Ringkasan Keuangan AI. Laporan tersebut MUST menampilkan total "Diambil pribadi" secara terpisah.

#### Scenario: Laporan bulanan
- **WHEN** bulan ini ada pemasukan Rp1.000.000, pengeluaran Sparepart Rp400.000, dan Ambil Pribadi Rp150.000
- **THEN** laporan menampilkan pengeluaran usaha Rp400.000, laba usaha Rp600.000, dan "Diambil pribadi Rp150.000"

### Requirement: Total ambil pribadi di Riwayat
Sistem SHALL menampilkan "Diambil pribadi bulan ini" di Riwayat bila totalnya lebih dari Rp0.

#### Scenario: Ada pengambilan pribadi
- **WHEN** bulan ini ada transaksi Ambil Pribadi Rp50.000 dan Rp100.000
- **THEN** Riwayat menampilkan "Diambil pribadi bulan ini Rp150.000"

#### Scenario: Tidak ada pengambilan pribadi
- **WHEN** bulan ini tidak ada transaksi Ambil Pribadi
- **THEN** Riwayat tidak menampilkan baris "Diambil pribadi bulan ini"
