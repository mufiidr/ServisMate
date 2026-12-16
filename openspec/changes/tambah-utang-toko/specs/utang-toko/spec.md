# Spec Delta

## Purpose

Mencatat sparepart yang diambil dari toko dengan sistem tempo, sehingga teknisi tahu berapa utang ke tiap toko dan kapan harus melunasinya.

## ADDED Requirements

### Requirement: Tandai pengeluaran tempo
Sistem SHALL menyediakan pilihan "Belum dibayar (tempo)" pada Catat Cepat dan edit transaksi, hanya untuk transaksi Pengeluaran. Pengeluaran tempo MUST tetap dihitung sebagai pengeluaran pekerjaan terkait sejak dicatat.

#### Scenario: Catat sparepart tempo
- **WHEN** pengguna mencatat pengeluaran Rp450.000 di "Toko Sinar" kategori "Sparepart", mencentang "Belum dibayar (tempo)", lalu menekan "Simpan"
- **THEN** Riwayat menampilkan transaksi itu dengan label "Tempo"

#### Scenario: Pemasukan tidak bisa tempo
- **WHEN** pengguna memilih jenis Pemasukan di Catat Cepat
- **THEN** pilihan "Belum dibayar (tempo)" tidak ditampilkan

#### Scenario: Untung pekerjaan tetap memotong modal tempo
- **WHEN** pekerjaan bertotal tagihan Rp300.000 punya pengeluaran tempo Rp120.000 yang belum dilunasi
- **THEN** detail pekerjaan menampilkan "Untung Rp180.000"

### Requirement: Lunasi utang toko
Sistem SHALL menyediakan tombol "Tandai Sudah Dibayar" pada pengeluaran tempo yang belum dilunasi. Setelah ditekan, sistem MUST menyimpan tanggal pelunasan hari ini dan transaksi tidak lagi terhitung sebagai utang.

#### Scenario: Melunasi utang
- **WHEN** pengguna menekan "Tandai Sudah Dibayar" pada transaksi tempo Rp450.000 di "Toko Sinar"
- **THEN** label berubah menjadi "Tempo · lunas 15 Des 2026" dan transaksi tidak muncul lagi di filter "Utang Toko"

#### Scenario: Tombol tidak tampil untuk transaksi biasa
- **WHEN** pengguna membuka pengeluaran yang tidak ditandai tempo
- **THEN** tombol "Tandai Sudah Dibayar" tidak ditampilkan
