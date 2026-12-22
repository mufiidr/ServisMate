# Spec Delta

## MODIFIED Requirements

### Requirement: Kategori servis elektronik
Sistem SHALL menyediakan kategori bawaan "Sparepart", "Alat Kerja", "Bahan Habis Pakai", "Transport ke Lokasi", "Operasional", dan "Ambil Pribadi" untuk pengeluaran, serta "Ongkos Servis" dan "Lainnya" untuk pemasukan. Nilai tersimpan tidak berubah; di layar, "Sparepart" MUST tampil sebagai "Spare Part" dan "Ambil Pribadi" sebagai "Keperluan Pribadi".

#### Scenario: Pilihan kategori
- **WHEN** pengguna membuka pilihan kategori pengeluaran
- **THEN** keenam kategori bawaan pengeluaran tampil, termasuk "Keperluan Pribadi"

#### Scenario: Catatan lama
- **WHEN** Riwayat menampilkan transaksi lama berkategori tersimpan "Ambil Pribadi"
- **THEN** kategorinya tampil sebagai "Keperluan Pribadi"

## ADDED Requirements

### Requirement: Aksi transaksi muncul setelah dibuka
Daftar transaksi SHALL hanya menampilkan ringkasan setiap transaksi. Tombol "Edit", "Hapus", dan "Tandai Sudah Dibayar" MUST tampil setelah transaksi dibuka.

#### Scenario: Transaksi tertutup
- **WHEN** pengguna membuka Riwayat
- **THEN** tidak ada tombol "Edit" atau "Hapus" yang tampil sebelum sebuah transaksi ditekan

#### Scenario: Transaksi dibuka
- **WHEN** pengguna menekan sebuah transaksi
- **THEN** rincian barang serta tombol "Edit" dan "Hapus" untuk transaksi itu tampil

### Requirement: Satu tombol laporan di Riwayat
Riwayat SHALL menyediakan satu tombol "Laporan" yang membuka pilihan "Unduh Excel/CSV" dan "Laporan untuk Pinjaman".

#### Scenario: Buka laporan
- **WHEN** pengguna menekan "Laporan"
- **THEN** pilihan "Unduh Excel/CSV" dan "Laporan untuk Pinjaman" tampil

### Requirement: Total utang pada filter utang
Saat filter "Utang Toko" dipilih, Riwayat SHALL menampilkan total seluruh utang yang belum dilunasi bila lebih dari Rp0.

#### Scenario: Ada utang
- **WHEN** ada utang belum lunas Rp450.000 dan Rp100.000, lalu pengguna memilih filter "Utang Toko"
- **THEN** Riwayat menampilkan "Total utang ke toko Rp550.000"
