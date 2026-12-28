# Spec Delta

## ADDED Requirements

### Requirement: Semua aksi yang menambah data bisa dilakukan offline
Aplikasi SHALL menerima aksi berikut tanpa internet dan mengirimnya sendiri saat online: foto struk, isi manual, pekerjaan baru, pembayaran pelanggan, klaim garansi, pakai spare part dari stok, tambah stok, tambah toko yang dikenali, dan tambah kategori. Isian MUST diperiksa di HP dengan aturan yang sama seperti di server sebelum disimpan. Data yang belum terkirim MUST NOT ditampilkan sebagai sudah tersimpan.

#### Scenario: Isi manual saat offline
- **WHEN** pengguna menyimpan pengeluaran Rp45.000 lewat Isi Manual saat HP offline
- **THEN** pesan "Internet terputus. Catatan disimpan di HP ini dan dikirim otomatis saat online." tampil, form kosong lagi, dan catatan itu ada di daftar "Catatan belum terkirim"

#### Scenario: Pekerjaan baru dengan foto barang
- **WHEN** pengguna membuat pekerjaan TV Bu Rina dengan foto barang saat offline, lalu HP kembali online
- **THEN** pekerjaan itu tampil di halaman Pekerjaan bersama fotonya

#### Scenario: Foto struk saat offline
- **WHEN** pengguna memotret struk saat offline, lalu HP kembali online
- **THEN** struk dibaca asisten dan hasilnya tersimpan atau menjadi pertanyaan di Beranda

#### Scenario: Isian salah
- **WHEN** pengguna menyimpan pembayaran bernilai Rp0 saat offline
- **THEN** pesan "Nominal harus lebih dari 0" tampil dan tidak ada yang masuk daftar tunggu

#### Scenario: Koneksi putus saat menyimpan
- **GIVEN** server sudah menyimpan pembayaran tetapi jawabannya tidak sampai ke HP
- **WHEN** pembayaran itu dikirim ulang
- **THEN** pembayarannya tercatat satu kali

### Requirement: Pilihan tetap tersedia saat offline
Form offline SHALL menampilkan pekerjaan, stok, dan kategori terakhir yang diketahui HP. Pekerjaan yang dibuat offline SHALL langsung bisa dipilih. Salinan di HP MUST NOT memuat nomor telepon pelanggan.

#### Scenario: Mencatat pembayaran pekerjaan lama
- **GIVEN** pekerjaan Kulkas Pak Budi sudah ada saat HP terakhir online
- **WHEN** pengguna membuka form pembayaran saat offline
- **THEN** Kulkas Pak Budi bisa dipilih beserta sisa tagihan terakhirnya

#### Scenario: DP untuk pekerjaan yang baru dibuat offline
- **GIVEN** pekerjaan TV Bu Rina dibuat saat offline dan belum terkirim
- **WHEN** pengguna mencatat DP Rp50.000 untuk pekerjaan itu, lalu HP kembali online
- **THEN** pekerjaan terkirim lebih dulu dan DP tercatat pada pekerjaan itu

### Requirement: Data yang ditolak bisa ditindaklanjuti
Bila server menolak data dari antrean, daftar tunggu SHALL menampilkan isi data, alasan penolakan, serta tombol "Kirim lagi" dan "Hapus". Data itu MUST NOT dikirim ulang otomatis dan MUST NOT menahan data lain.

#### Scenario: Pembayaran melebihi sisa tagihan
- **GIVEN** sisa tagihan sudah berkurang menjadi Rp20.000 dari HP lain
- **WHEN** pembayaran offline Rp50.000 terkirim
- **THEN** pembayaran itu bertanda "Perlu dicek" dengan alasan "Pembayaran melebihi sisa tagihan Rp20.000", dan data berikutnya tetap dikirim

#### Scenario: Stok sudah habis
- **WHEN** pemakaian stok offline terkirim setelah stoknya habis
- **THEN** datanya bertanda "Perlu dicek" beserta alasannya dan stok tidak menjadi negatif

### Requirement: Foto yang menunggu dibatasi
Foto SHALL dikecilkan sebelum disimpan di HP. Paling banyak 20 foto boleh menunggu, dan foto berikutnya MUST ditolak dengan pesan tanpa menghapus foto yang sudah ada.

#### Scenario: Foto kedua puluh satu
- **GIVEN** 20 foto menunggu dikirim
- **WHEN** pengguna memotret struk lagi saat offline
- **THEN** pesan "Sudah ada 20 foto yang menunggu. Sambungkan internet dulu, atau ketik catatannya." tampil

## MODIFIED Requirements

### Requirement: Satu catatan menjadi paling banyak satu transaksi
Pengiriman ulang data yang sama MUST NOT membuat data kedua untuk semua jenis aksi, termasuk saat jawaban pertama tidak sampai ke HP atau aplikasi terbuka di dua tab. Pemakaian stok yang dikirim ulang MUST NOT mengurangi stok dua kali.

#### Scenario: Jawaban pertama hilang
- **GIVEN** catatan sudah tersimpan di database tetapi HP tidak menerima jawabannya
- **WHEN** catatan yang sama dikirim ulang
- **THEN** jumlah transaksi tidak bertambah dan catatan hilang dari daftar tunggu

#### Scenario: Penyimpanan berhenti di tengah jalan
- **GIVEN** transaksi sudah dibuat tetapi rincian atau pertanyaannya gagal disimpan
- **WHEN** catatan yang sama dikirim ulang
- **THEN** hasil akhirnya satu transaksi lengkap dengan rincian dan pertanyaannya

#### Scenario: Dua catatan berisi sama
- **WHEN** pengguna sengaja menulis "beli timah 20 ribu" dua kali saat offline
- **THEN** keduanya diproses sebagai catatan yang berbeda

#### Scenario: Pemakaian stok terkirim ulang
- **GIVEN** stok kapasitor 5 dan pemakaian 2 sudah tersimpan, tetapi HP tidak menerima jawabannya
- **WHEN** pemakaian yang sama dikirim ulang
- **THEN** stok kapasitor tetap 3

### Requirement: Tanggal mengikuti saat ditulis
Tanggal data offline SHALL dihitung dari waktu data ditulis, dalam zona waktu Indonesia Barat, kecuali pengguna memilih tanggal sendiri di form. Untuk pekerjaan baru, waktu itu menjadi tanggal masuk. Bila waktu di HP lebih maju daripada server, waktu server yang dipakai.

#### Scenario: Terkirim keesokan harinya
- **WHEN** "beli IC 45 ribu" ditulis offline pada 24 Des 2026 dan terkirim pada 25 Des 2026
- **THEN** transaksinya bertanggal 24 Des 2026

#### Scenario: Pekerjaan terkirim keesokan harinya
- **WHEN** pekerjaan dibuat offline pada 24 Des 2026 dan terkirim pada 25 Des 2026
- **THEN** tanggal masuknya 24 Des 2026

#### Scenario: Jam HP salah
- **WHEN** jam HP menunjukkan 1 Jan 2030 dan catatan terkirim pada 25 Des 2026
- **THEN** transaksinya bertanggal 25 Des 2026

### Requirement: Catatan yang belum berhasil tidak hilang
Data SHALL hanya dihapus dari HP setelah server menyatakan sudah tercatat atau pengguna menghapusnya sendiri. Bila server gangguan atau sesi habis, pengiriman MUST berhenti dan dicoba lagi kemudian. Bila hanya AI yang sibuk, data yang tidak butuh AI MUST tetap dikirim. Bila asisten tidak memahami isi catatan teks, catatan MUST ditandai "Belum dipahami asisten" dan tidak dikirim ulang otomatis.

#### Scenario: Server AI sibuk
- **GIVEN** satu foto struk, satu catatan teks, dan satu pembayaran menunggu
- **WHEN** server AI sedang sibuk
- **THEN** pembayaran terkirim, sedangkan foto dan catatan teks tetap menunggu

#### Scenario: Catatan tidak dipahami
- **WHEN** asisten tidak memahami catatan "beli itu tadi"
- **THEN** catatan bertanda "Belum dipahami asisten" dengan pilihan "Perbaiki" dan "Hapus", dan data berikutnya tetap diproses

#### Scenario: Foto buram
- **WHEN** foto struk dari antrean tidak terbaca
- **THEN** foto itu tampil di daftar bertanda "Perlu dicek" beserta alasannya dan bisa dikirim lagi atau dihapus

#### Scenario: Memperbaiki catatan
- **WHEN** pengguna menekan "Perbaiki" pada catatan teks
- **THEN** teksnya berpindah ke kotak isian untuk diubah dan dikirim lagi

#### Scenario: Menghapus catatan
- **WHEN** pengguna menekan "Hapus" lalu "Ya, hapus"
- **THEN** data hilang dari HP dan tidak pernah dikirim
