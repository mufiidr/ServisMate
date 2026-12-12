# Spec Delta

## Purpose

Mencatat pengeluaran dan pemasukan teknisi, baik manual maupun dari foto struk, lalu menampilkannya di riwayat yang bisa dicari dan difilter.

## ADDED Requirements

### Requirement: Catat Cepat
Sistem SHALL memungkinkan pengguna mencatat transaksi manual berisi tipe (Pengeluaran/Pemasukan), nominal rupiah bulat > 0, tempat, kategori, tanggal, dan pekerjaan terkait yang opsional. Tersedia tombol +5rb, +10rb, +50rb, dan +100rb.

#### Scenario: Catat pengeluaran manual
- **WHEN** pengguna memilih Pengeluaran, menekan +10rb dua kali, memilih kategori "Transport ke Lokasi", lalu menekan "Simpan"
- **THEN** transaksi pengeluaran Rp20.000 tersimpan dan muncul di Riwayat

#### Scenario: Nominal nol
- **WHEN** pengguna menyimpan dengan nominal Rp0
- **THEN** sistem menolak dan menampilkan "Nominal harus lebih dari 0"

### Requirement: Kategori servis elektronik
Sistem SHALL menyediakan kategori bawaan "Sparepart", "Alat Kerja", "Bahan Habis Pakai", "Transport ke Lokasi", dan "Operasional" untuk pengeluaran, serta "Ongkos Servis" dan "Lainnya" untuk pemasukan.

#### Scenario: Pilihan kategori
- **WHEN** pengguna membuka pilihan kategori pengeluaran
- **THEN** kelima kategori bawaan pengeluaran tampil

### Requirement: Unggah foto struk
Sistem SHALL menerima foto dari kamera atau galeri (JPG/PNG/WebP), mengecilkannya di perangkat hingga sisi terpanjang ≤ 1600 px sebelum diunggah, lalu menyerahkannya ke agen.

#### Scenario: Foto besar dikompres
- **WHEN** pengguna memilih foto 4000×3000 px
- **THEN** berkas yang diunggah berukuran sisi terpanjang ≤ 1600 px

### Requirement: Validasi total struk
Sistem SHALL membandingkan jumlah subtotal item dengan total struk. Jika berbeda, transaksi MUST berstatus "Perlu Dicek".

#### Scenario: Total tidak cocok
- **WHEN** struk berisi item Rp65.000 dan Rp20.000 dengan total tertulis Rp90.000
- **THEN** transaksi tersimpan berstatus "Perlu Dicek"

### Requirement: Pesan error yang membedakan penyebab
Sistem SHALL menampilkan pesan berbeda untuk foto yang tidak terbaca dan untuk layanan AI yang sibuk atau habis kuota.

#### Scenario: Foto tidak terbaca
- **WHEN** agen tidak dapat membaca total dari foto
- **THEN** pengguna melihat "Foto struk kurang jelas. Coba foto ulang di tempat terang dan pastikan seluruh struk terlihat."

#### Scenario: AI sibuk
- **WHEN** layanan AI mengembalikan batas kuota (429) atau sedang tidak tersedia
- **THEN** pengguna melihat "Server AI sedang sibuk. Coba lagi sebentar lagi, atau pakai Catat Cepat."

### Requirement: Riwayat dengan pencarian dan filter
Sistem SHALL menampilkan transaksi terbaru lebih dulu, dengan pencarian berdasarkan tempat atau nama item, serta filter "Semua", "Perlu Dicek", "Hari Ini", dan "Bulan Ini".

#### Scenario: Filter Perlu Dicek
- **WHEN** pengguna memilih filter "Perlu Dicek"
- **THEN** hanya transaksi berstatus "Perlu Dicek" yang tampil

#### Scenario: Cari toko
- **WHEN** pengguna mengetik "jaya"
- **THEN** hanya transaksi dari tempat yang mengandung "jaya" (tanpa membedakan huruf besar/kecil) atau item yang mengandung "jaya" yang tampil

### Requirement: Penanda kuning
Sistem SHALL menandai item struk yang dibaca dengan keyakinan rendah memakai latar kuning dan teks "Cek lagi".

#### Scenario: Item buram
- **WHEN** sebuah item ditandai tidak yakin oleh agen
- **THEN** item itu tampil dengan latar kuning dan teks "Cek lagi" di detail transaksi
