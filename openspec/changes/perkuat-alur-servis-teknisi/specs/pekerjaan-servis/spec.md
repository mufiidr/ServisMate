# Spec Delta

## MODIFIED Requirements

### Requirement: Membuat pekerjaan servis
Sistem SHALL memungkinkan pengguna membuat pekerjaan dengan nama pelanggan (wajib), no. HP, perangkat (wajib), kerusakan, tarif jasa, dan harga sparepart ke pelanggan, keduanya dalam rupiah bulat ≥ 0 dengan nilai awal Rp0. Pekerjaan baru berstatus "Diterima".

#### Scenario: Simpan pekerjaan baru
- **WHEN** pengguna mengisi pelanggan "Bu Rina", perangkat "TV LED 32 inci", kerusakan "Mati total, bagian power", tarif Rp150.000 lalu menekan "Simpan Pekerjaan"
- **THEN** pekerjaan tersimpan dengan status "Diterima", harga sparepart Rp0, dan muncul di daftar Pekerjaan

#### Scenario: Data wajib kosong
- **WHEN** pengguna menyimpan tanpa nama pelanggan
- **THEN** sistem menolak dan menampilkan "Nama pelanggan wajib diisi"

#### Scenario: Harga sparepart negatif
- **WHEN** pengguna mengisi harga sparepart ke pelanggan -Rp5.000
- **THEN** sistem menolak dan menampilkan "Harga sparepart tidak boleh negatif"

### Requirement: Status pekerjaan
Sistem SHALL mendukung alur status "Diterima" → "Dikerjakan" → "Siap Diambil" → "Lunas". Saat ditandai "Siap Diambil", sistem MUST mencatat tanggal selesai. Saat ditandai "Lunas", sistem MUST mencatat pemasukan sebesar total tagihan yang dikaitkan ke pekerjaan tersebut. Status "Lunas" tidak bisa dimajukan lagi.

#### Scenario: Mulai mengerjakan
- **WHEN** pekerjaan berstatus "Diterima" lalu pengguna menekan "Mulai Kerjakan"
- **THEN** status menjadi "Dikerjakan"

#### Scenario: Tandai siap diambil
- **WHEN** pekerjaan berstatus "Dikerjakan" lalu pengguna menekan "Tandai Siap Diambil"
- **THEN** status menjadi "Siap Diambil" dan tanggal selesai berisi tanggal hari ini

#### Scenario: Tandai lunas
- **WHEN** pekerjaan berstatus "Siap Diambil" dengan tarif jasa Rp300.000 dan harga sparepart Rp120.000 ditandai "Lunas"
- **THEN** status menjadi "Lunas" dan Riwayat menampilkan pemasukan Rp420.000 untuk pekerjaan itu

#### Scenario: Klik ganda tidak mencatat dua kali
- **WHEN** tombol "Tandai Lunas" ditekan dua kali berturut-turut
- **THEN** hanya satu pemasukan yang tercatat

### Requirement: Untung per pekerjaan
Sistem SHALL menghitung untung pekerjaan sebagai total tagihan dikurangi total pengeluaran yang dikaitkan ke pekerjaan itu, lalu menampilkannya di detail dan daftar pekerjaan. Nilai negatif ditampilkan sebagai rugi.

#### Scenario: Pekerjaan untung
- **WHEN** pekerjaan bertarif jasa Rp150.000 tanpa harga sparepart memiliki pengeluaran Rp85.000
- **THEN** detail pekerjaan menampilkan "Untung Rp65.000"

#### Scenario: Pekerjaan rugi
- **WHEN** pekerjaan bertarif jasa Rp100.000 tanpa harga sparepart memiliki pengeluaran Rp130.000
- **THEN** detail pekerjaan menampilkan "Rugi Rp30.000"

#### Scenario: Sparepart ditagihkan ke pelanggan
- **WHEN** pekerjaan bertarif jasa Rp150.000 dengan harga sparepart ke pelanggan Rp120.000 memiliki pengeluaran sparepart Rp85.000
- **THEN** detail pekerjaan menampilkan "Untung Rp185.000"

## ADDED Requirements

### Requirement: Total tagihan pekerjaan
Sistem SHALL menghitung total tagihan pekerjaan sebagai tarif jasa ditambah harga sparepart ke pelanggan, dan menampilkannya di detail pekerjaan bersama rinciannya.

#### Scenario: Rincian tagihan di detail
- **WHEN** pengguna membuka detail pekerjaan bertarif jasa Rp150.000 dengan harga sparepart Rp120.000
- **THEN** detail menampilkan "Jasa Rp150.000", "Sparepart Rp120.000", dan "Total tagihan Rp270.000"

### Requirement: Menunggu sparepart
Sistem SHALL memungkinkan pekerjaan berstatus "Dikerjakan" dipindah ke "Menunggu Sparepart", dan dari "Menunggu Sparepart" kembali ke "Dikerjakan".

#### Scenario: Tunggu sparepart
- **WHEN** pekerjaan berstatus "Dikerjakan" lalu pengguna menekan "Tunggu Sparepart"
- **THEN** status menjadi "Menunggu Sparepart"

#### Scenario: Sparepart datang
- **WHEN** pekerjaan berstatus "Menunggu Sparepart" lalu pengguna menekan "Lanjut Kerjakan"
- **THEN** status menjadi "Dikerjakan"

### Requirement: Membatalkan pekerjaan
Sistem SHALL memungkinkan pekerjaan yang belum "Lunas" dibatalkan dengan ongkos cek opsional (rupiah bulat ≥ 0). Pekerjaan batal berstatus "Batal", tagihannya menjadi sebesar ongkos cek, dan status "Batal" tidak bisa diubah lagi. Jika ongkos cek lebih dari Rp0, sistem MUST mencatat pemasukan sebesar ongkos cek yang dikaitkan ke pekerjaan itu.

#### Scenario: Batal dengan ongkos cek
- **WHEN** pengguna membatalkan pekerjaan berstatus "Dikerjakan" dengan ongkos cek Rp50.000
- **THEN** status menjadi "Batal", Riwayat menampilkan pemasukan Rp50.000 untuk pekerjaan itu, dan detail menampilkan "Total tagihan Rp50.000"

#### Scenario: Batal tanpa ongkos cek
- **WHEN** pengguna membatalkan pekerjaan berstatus "Diterima" dengan ongkos cek Rp0
- **THEN** status menjadi "Batal" dan tidak ada pemasukan yang dicatat

#### Scenario: Pekerjaan lunas tidak bisa dibatalkan
- **WHEN** pekerjaan berstatus "Lunas" dibuka
- **THEN** tombol "Batalkan Pekerjaan" tidak ditampilkan

#### Scenario: Ongkos cek negatif
- **WHEN** pengguna membatalkan dengan ongkos cek -Rp10.000
- **THEN** sistem menolak dan menampilkan "Ongkos cek tidak boleh negatif"

### Requirement: Pekerjaan aktif
Sistem SHALL menganggap pekerjaan berstatus "Diterima", "Dikerjakan", "Menunggu Sparepart", dan "Siap Diambil" sebagai pekerjaan aktif yang bisa menerima pengeluaran. Hanya pekerjaan aktif yang boleh menjadi kandidat agen saat mencocokkan struk dan menjadi pilihan saat mengaitkan transaksi di Catat Cepat.

#### Scenario: Struk sparepart saat menunggu sparepart
- **GIVEN** satu-satunya pekerjaan Pak Budi berstatus "Menunggu Sparepart"
- **WHEN** agen mencari pekerjaan kandidat untuk struk sparepart
- **THEN** pekerjaan Pak Budi termasuk dalam daftar kandidat

#### Scenario: Pekerjaan batal dan lunas bukan kandidat
- **GIVEN** pekerjaan Bu Rina berstatus "Batal" dan pekerjaan Andi berstatus "Lunas"
- **WHEN** pengguna membuka pilihan pekerjaan di Catat Cepat
- **THEN** kedua pekerjaan itu tidak muncul sebagai pilihan
