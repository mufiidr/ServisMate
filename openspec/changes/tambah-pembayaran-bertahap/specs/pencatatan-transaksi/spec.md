# Spec Delta

## ADDED Requirements

### Requirement: Metode bayar transaksi
Sistem SHALL menyimpan metode bayar "Tunai", "Transfer", atau "QRIS" pada setiap transaksi, dengan nilai awal "Tunai". Catat Cepat, edit transaksi, dan catat pembayaran pekerjaan MUST menyediakan pilihan metode. Transaksi yang disimpan agen memakai "Tunai".

#### Scenario: Catat pengeluaran lewat transfer
- **WHEN** pengguna mencatat pengeluaran Rp85.000 di Catat Cepat dengan metode "Transfer"
- **THEN** transaksi tersimpan dengan metode "Transfer" dan Riwayat menampilkan label "Transfer" pada transaksi itu

#### Scenario: Data lama
- **WHEN** Riwayat menampilkan transaksi yang dibuat sebelum fitur metode bayar ada
- **THEN** transaksi itu berlabel "Tunai"

### Requirement: Ringkasan per metode di Riwayat
Sistem SHALL menampilkan ringkasan bulan berjalan di Riwayat berupa uang bersih (pemasukan − pengeluaran) untuk kelompok "Tunai" dan kelompok "Transfer/QRIS". Transaksi yang masih menunggu konfirmasi tidak dihitung.

#### Scenario: Ringkasan bulan ini
- **WHEN** bulan ini ada pemasukan tunai Rp300.000, pengeluaran tunai Rp85.000, dan pemasukan QRIS Rp170.000
- **THEN** Riwayat menampilkan "Tunai Rp215.000" dan "Transfer/QRIS Rp170.000"
