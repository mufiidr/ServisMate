# Spec Delta

## Purpose

Mengelola sparepart sisa yang disimpan teknisi, termasuk memakainya untuk pekerjaan servis agar modalnya ikut dihitung dalam untung pekerjaan.

## ADDED Requirements

### Requirement: Pakai stok untuk pekerjaan
Sistem SHALL memungkinkan pengguna memilih sparepart dari stok dan jumlah (bilangan bulat ≥ 1) di detail pekerjaan yang belum Lunas atau Batal. Sistem MUST mengurangi jumlah stok dan mencatat pemakaian dengan nama dan harga beli saat itu.

#### Scenario: Pakai kapasitor dari stok
- **WHEN** stok "Kapasitor 2uF" tersisa 3 pcs dengan harga beli Rp15.000/pcs, lalu pengguna menekan "Pakai dari Stok" di pekerjaan Kulkas Pak Budi, memilih "Kapasitor 2uF" jumlah 2, dan menekan "Pakai"
- **THEN** stok "Kapasitor 2uF" tersisa 1 pcs dan detail pekerjaan menampilkan "Kapasitor 2uF × 2 · Rp30.000" di bagian "Sparepart dari stok"

#### Scenario: Jumlah melebihi stok
- **WHEN** stok tersisa 1 pcs dan pengguna memakai jumlah 2
- **THEN** sistem menolak dan menampilkan "Stok Kapasitor 2uF hanya tersisa 1"

#### Scenario: Stok habis
- **WHEN** pengguna memakai seluruh sisa stok sebuah sparepart
- **THEN** sparepart itu hilang dari daftar Stok Sparepart Sisa dan rincian pemakaian di pekerjaan tetap tampil

#### Scenario: Stok kosong
- **WHEN** tidak ada sparepart di stok
- **THEN** tombol "Pakai dari Stok" tidak ditampilkan

### Requirement: Pemakaian stok bukan pengeluaran kas
Pemakaian stok MUST tidak membuat transaksi baru dan tidak mengubah total pengeluaran di Riwayat atau laporan.

#### Scenario: Riwayat tidak berubah
- **WHEN** pengguna memakai stok senilai Rp30.000 untuk sebuah pekerjaan
- **THEN** Riwayat tidak menampilkan transaksi baru

### Requirement: Kembalikan pemakaian ke stok
Sistem SHALL menyediakan tombol "Kembalikan ke Stok" pada setiap pemakaian stok di pekerjaan yang belum Lunas atau Batal. Setelah ditekan, pemakaian dihapus dan jumlahnya ditambahkan kembali ke stok dengan nama dan harga beli yang sama.

#### Scenario: Salah pilih sparepart
- **WHEN** pengguna menekan "Kembalikan ke Stok" pada pemakaian "Kapasitor 2uF × 2"
- **THEN** pemakaian hilang dari detail pekerjaan dan stok "Kapasitor 2uF" bertambah 2 pcs

#### Scenario: Stok asal sudah terhapus
- **WHEN** pemakaian dikembalikan padahal baris stok asalnya sudah habis dan terhapus
- **THEN** stok "Kapasitor 2uF" muncul lagi dengan jumlah 2 dan harga beli Rp15.000/pcs
