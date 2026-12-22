# Spec Delta

## MODIFIED Requirements

### Requirement: Status pekerjaan
Sistem SHALL mendukung alur status "Diterima" → "Dikerjakan" → "Siap Diambil" → "Lunas". Saat ditandai "Siap Diambil", sistem MUST mencatat tanggal selesai. Saat ditandai "Lunas", sistem MUST mencatat pemasukan sebesar sisa tagihan yang dikaitkan ke pekerjaan tersebut dengan metode bayar pilihan pengguna, dan tidak mencatat pemasukan bila sisa tagihan Rp0. Status "Lunas" tidak bisa dimajukan lagi.

#### Scenario: Mulai mengerjakan
- **WHEN** pekerjaan berstatus "Diterima" lalu pengguna menekan "Mulai Kerjakan"
- **THEN** status menjadi "Dikerjakan"

#### Scenario: Tandai siap diambil
- **WHEN** pekerjaan berstatus "Dikerjakan" lalu pengguna menekan "Tandai Siap Diambil"
- **THEN** status menjadi "Siap Diambil" dan tanggal selesai berisi tanggal hari ini

#### Scenario: Pilih metode sebelum lunas
- **WHEN** pekerjaan "Siap Diambil" bersisa tagihan Rp100.000 lalu pengguna menekan "Tandai Lunas"
- **THEN** sistem menampilkan "Terima Rp100.000 lewat" dengan pilihan "Tunai", "Transfer", "QRIS", dan "Batal", dan status belum berubah

#### Scenario: Tandai lunas
- **WHEN** pekerjaan berstatus "Siap Diambil" dengan tarif jasa Rp300.000 dan harga sparepart Rp120.000 ditandai "Lunas" dengan metode "QRIS"
- **THEN** status menjadi "Lunas" dan Riwayat menampilkan pemasukan Rp420.000 berlabel "QRIS" untuk pekerjaan itu

#### Scenario: Tandai lunas setelah DP
- **WHEN** pekerjaan berstatus "Siap Diambil" bertotal tagihan Rp270.000 yang sudah menerima DP Rp100.000 ditandai "Lunas"
- **THEN** status menjadi "Lunas", pemasukan baru yang tercatat Rp170.000, dan total pemasukan pekerjaan itu Rp270.000

#### Scenario: Tandai lunas saat sudah dibayar penuh
- **WHEN** pekerjaan berstatus "Siap Diambil" bersisa tagihan Rp0 ditandai "Lunas"
- **THEN** status langsung menjadi "Lunas" tanpa pertanyaan metode dan tidak ada pemasukan baru yang tercatat

#### Scenario: Klik ganda tidak mencatat dua kali
- **WHEN** pilihan metode bayar ditekan dua kali berturut-turut
- **THEN** hanya satu pemasukan yang tercatat

## ADDED Requirements

### Requirement: Filter daftar pekerjaan
Halaman Pekerjaan SHALL menyediakan filter "Aktif", "Selesai", dan "Semua", dengan "Aktif" sebagai pilihan awal. "Aktif" berisi pekerjaan Diterima, Dikerjakan, Menunggu Spare Part, dan Siap Diambil. "Selesai" berisi pekerjaan Lunas dan Batal.

#### Scenario: Pilihan awal
- **WHEN** ada 4 pekerjaan aktif, 1 Lunas, dan 1 Batal, lalu pengguna membuka halaman Pekerjaan
- **THEN** hanya 4 pekerjaan aktif yang tampil dan "Aktif" ditandai terpilih

#### Scenario: Tidak ada pekerjaan aktif
- **WHEN** semua pekerjaan sudah Lunas atau Batal dan filter "Aktif" terpilih
- **THEN** halaman menampilkan "Tidak ada pekerjaan aktif" beserta tombol "Pekerjaan Baru"

### Requirement: Total belum dibayar di halaman Pekerjaan
Pada filter "Aktif", halaman Pekerjaan SHALL menampilkan total sisa tagihan semua pekerjaan Siap Diambil bila totalnya lebih dari Rp0.

#### Scenario: Ada tagihan
- **WHEN** ada 2 pekerjaan Siap Diambil dengan sisa Rp300.000 dan Rp60.000
- **THEN** halaman menampilkan "Belum dibayar pelanggan Rp360.000"

#### Scenario: Tidak ada tagihan
- **WHEN** tidak ada sisa tagihan pada pekerjaan Siap Diambil
- **THEN** baris "Belum dibayar pelanggan" tidak tampil

### Requirement: Edit dan hapus pekerjaan di halaman detail
Kartu di daftar pekerjaan SHALL membuka detail saat ditekan dan MUST NOT memuat tombol "Edit" atau "Hapus". Kedua tombol itu tersedia di detail pekerjaan.

#### Scenario: Membuka detail
- **WHEN** pengguna menekan kartu "Servis HP Andi"
- **THEN** detail pekerjaan terbuka dan menyediakan "Edit" serta "Hapus"
