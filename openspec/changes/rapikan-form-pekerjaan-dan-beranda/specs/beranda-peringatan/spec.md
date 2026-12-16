# Spec Delta

## ADDED Requirements

### Requirement: Kartu saldo keuntungan bersih
Kotak paling atas beranda SHALL berupa kartu saldo bergaya bank digital yang menampilkan "Keuntungan Bersih" (pemasukan final dikurangi pengeluaran usaha final) sebagai angka terbesar, baris "Uang Masuk" dan "Uang Keluar", serta "Untung dari pekerjaan". Nilai negatif MUST tampil dengan label "Rugi Bersih". Kotak ini MUST NOT lagi menampilkan "Belum dibayar pelanggan" maupun "sedang dikerjakan".

#### Scenario: Saldo tampil
- **WHEN** pemasukan final Rp375.000 dan pengeluaran usaha final Rp205.000
- **THEN** kartu menampilkan "Keuntungan Bersih" Rp170.000, "Uang Masuk" Rp375.000, dan "Uang Keluar" Rp205.000

#### Scenario: Rugi
- **WHEN** pengeluaran usaha final lebih besar dari pemasukan final sebesar Rp330.000
- **THEN** kartu menampilkan "Rugi Bersih" -Rp330.000

### Requirement: Sembunyikan nominal saldo
Kartu saldo SHALL punya tombol mata untuk menyembunyikan nominal menjadi "Rp •••••", dan pilihan itu MUST diingat di perangkat yang sama.

#### Scenario: Sembunyikan nominal
- **WHEN** pengguna menekan tombol mata lalu memuat ulang beranda
- **THEN** semua nominal di kartu saldo tampil "Rp •••••"

### Requirement: Kartu belum dibayar pelanggan
Beranda SHALL menampilkan kartu "Belum Dibayar Pelanggan" bila ada pekerjaan Siap Diambil dengan sisa tagihan lebih dari 0. Kartu MUST menampilkan total sisa tagihan, jumlah pekerjaannya ("<n> pekerjaan menunggu pembayaran"), dan maksimal 3 pekerjaan dengan sisa tagihan terbesar yang masing-masing menuju detail pekerjaan, serta tautan "Lihat semua" ke daftar pekerjaan. Bila tidak ada, kartu MUST NOT tampil.

#### Scenario: Ada piutang
- **WHEN** ada 2 pekerjaan Siap Diambil dengan sisa Rp300.000 dan Rp60.000
- **THEN** kartu menampilkan total Rp360.000, "2 pekerjaan menunggu pembayaran", dan kedua pekerjaan urut dari Rp300.000

#### Scenario: Tidak ada piutang
- **WHEN** tidak ada pekerjaan Siap Diambil dengan sisa tagihan
- **THEN** kartu "Belum Dibayar Pelanggan" tidak tampil

### Requirement: Peringatan jadwal pengambilan
Peringatan beranda untuk pekerjaan yang melewati tanggal jadwal pengambilan SHALL berbunyi "<nama pekerjaan> lewat jadwal pengambilan <n> hari (<tanggal>)."

#### Scenario: Lewat jadwal
- **WHEN** Servis TV Bu Rina berjadwal ambil 14 Des 2026, belum Siap Diambil, dan hari ini 16 Des 2026
- **THEN** beranda menampilkan "Servis TV Bu Rina lewat jadwal pengambilan 2 hari (14 Des 2026)."
