# Spec Delta

## ADDED Requirements

### Requirement: Riwayat dan laporan mencakup semua transaksi
Kartu per metode, pencarian, filter, laporan, dan ekspor CSV di Riwayat MUST dihitung dari semua transaksi pengguna, berapa pun jumlahnya. Daftar SHALL menampilkan paling banyak 100 transaksi terbaru lebih dulu dan menyediakan "Tampilkan lebih banyak" bila masih ada sisanya.

#### Scenario: Lebih dari 200 transaksi
- **GIVEN** bulan ini ada 250 pemasukan tunai masing-masing Rp10.000
- **WHEN** pengguna membuka Riwayat dan laporan
- **THEN** kartu Tunai dan pemasukan bulan ini di laporan sama-sama Rp2.500.000

#### Scenario: Menampilkan sisanya
- **GIVEN** ada 250 transaksi
- **WHEN** pengguna membuka Riwayat lalu menekan "Tampilkan lebih banyak"
- **THEN** daftar bertambah dari 100 menjadi 200 transaksi

#### Scenario: Mencari catatan lama
- **GIVEN** transaksi dari "Toko Jaya" adalah yang paling lama dari 250 transaksi
- **WHEN** pengguna mencari "jaya"
- **THEN** transaksi itu tampil

#### Scenario: Pencarian tanpa hasil
- **WHEN** pengguna mencari "xyz" dan tidak ada yang cocok
- **THEN** halaman menampilkan "Tidak ada yang cocok dengan “xyz”" dan pilihan "Hapus pencarian"

### Requirement: Isian catat bertahan saat gagal
Bila asisten gagal memproses teks, teks yang diketik pengguna MUST tetap ada di layar bersama pesan gagalnya.

#### Scenario: Layanan gangguan saat mencatat
- **WHEN** pengguna mengirim "beli kapasitor 15 ribu" saat layanan tidak bisa dihubungi
- **THEN** pesan gagal tampil dan teks itu masih ada di kotak isian
