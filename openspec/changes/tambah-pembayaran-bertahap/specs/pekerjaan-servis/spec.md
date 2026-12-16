# Spec Delta

## MODIFIED Requirements

### Requirement: Status pekerjaan
Sistem SHALL mendukung alur status "Diterima" → "Dikerjakan" → "Siap Diambil" → "Lunas". Saat ditandai "Siap Diambil", sistem MUST mencatat tanggal selesai. Saat ditandai "Lunas", sistem MUST mencatat pemasukan sebesar sisa tagihan yang dikaitkan ke pekerjaan tersebut, dan tidak mencatat pemasukan bila sisa tagihan Rp0. Status "Lunas" tidak bisa dimajukan lagi.

#### Scenario: Mulai mengerjakan
- **WHEN** pekerjaan berstatus "Diterima" lalu pengguna menekan "Mulai Kerjakan"
- **THEN** status menjadi "Dikerjakan"

#### Scenario: Tandai siap diambil
- **WHEN** pekerjaan berstatus "Dikerjakan" lalu pengguna menekan "Tandai Siap Diambil"
- **THEN** status menjadi "Siap Diambil" dan tanggal selesai berisi tanggal hari ini

#### Scenario: Tandai lunas
- **WHEN** pekerjaan berstatus "Siap Diambil" dengan tarif jasa Rp300.000 dan harga sparepart Rp120.000 ditandai "Lunas"
- **THEN** status menjadi "Lunas" dan Riwayat menampilkan pemasukan Rp420.000 untuk pekerjaan itu

#### Scenario: Tandai lunas setelah DP
- **WHEN** pekerjaan berstatus "Siap Diambil" bertotal tagihan Rp270.000 yang sudah menerima DP Rp100.000 ditandai "Lunas"
- **THEN** status menjadi "Lunas", pemasukan baru yang tercatat Rp170.000, dan total pemasukan pekerjaan itu Rp270.000

#### Scenario: Tandai lunas saat sudah dibayar penuh
- **WHEN** pekerjaan berstatus "Siap Diambil" bersisa tagihan Rp0 ditandai "Lunas"
- **THEN** status menjadi "Lunas" dan tidak ada pemasukan baru yang tercatat

#### Scenario: Klik ganda tidak mencatat dua kali
- **WHEN** tombol "Tandai Lunas" ditekan dua kali berturut-turut
- **THEN** hanya satu pemasukan yang tercatat

### Requirement: Membatalkan pekerjaan
Sistem SHALL memungkinkan pekerjaan yang belum "Lunas" dibatalkan dengan ongkos cek opsional (rupiah bulat ≥ 0). Pekerjaan batal berstatus "Batal", tagihannya menjadi sebesar ongkos cek, dan status "Batal" tidak bisa diubah lagi. Sistem MUST mencatat pemasukan sebesar ongkos cek dikurangi pembayaran yang sudah masuk bila hasilnya lebih dari Rp0, dan mencatat pengeluaran "Pengembalian ke Pelanggan" bila pembayaran melebihi ongkos cek.

#### Scenario: Batal dengan ongkos cek
- **WHEN** pengguna membatalkan pekerjaan berstatus "Dikerjakan" tanpa pembayaran dengan ongkos cek Rp50.000
- **THEN** status menjadi "Batal", Riwayat menampilkan pemasukan Rp50.000 untuk pekerjaan itu, dan detail menampilkan "Total tagihan Rp50.000"

#### Scenario: Batal tanpa ongkos cek
- **WHEN** pengguna membatalkan pekerjaan berstatus "Diterima" tanpa pembayaran dengan ongkos cek Rp0
- **THEN** status menjadi "Batal" dan tidak ada pemasukan yang dicatat

#### Scenario: Batal setelah DP lebih besar dari ongkos cek
- **WHEN** pekerjaan yang sudah menerima DP Rp100.000 dibatalkan dengan ongkos cek Rp50.000
- **THEN** status menjadi "Batal", tidak ada pemasukan baru, sistem menampilkan "Kembalikan Rp50.000 ke pelanggan", dan Riwayat menampilkan pengeluaran Rp50.000 "Pengembalian ke Pelanggan"

#### Scenario: Batal setelah DP lebih kecil dari ongkos cek
- **WHEN** pekerjaan yang sudah menerima DP Rp30.000 dibatalkan dengan ongkos cek Rp50.000
- **THEN** status menjadi "Batal" dan pemasukan baru yang tercatat Rp20.000

#### Scenario: Pekerjaan lunas tidak bisa dibatalkan
- **WHEN** pekerjaan berstatus "Lunas" dibuka
- **THEN** tombol "Batalkan Pekerjaan" tidak ditampilkan

#### Scenario: Ongkos cek negatif
- **WHEN** pengguna membatalkan dengan ongkos cek -Rp10.000
- **THEN** sistem menolak dan menampilkan "Ongkos cek tidak boleh negatif"
