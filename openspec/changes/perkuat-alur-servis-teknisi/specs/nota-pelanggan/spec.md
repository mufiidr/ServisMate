# Spec Delta

## Purpose

Menyusun nota tagihan untuk pelanggan berdasarkan harga jual jasa dan sparepart, sehingga pelanggan menerima tagihan yang jelas tanpa melihat harga modal teknisi.

## ADDED Requirements

### Requirement: Isi nota tagihan
Sistem SHALL menyusun nota tagihan berisi nama pelanggan, perangkat, kerusakan, rincian "Jasa servis" dan "Sparepart" sebagai harga jual, total tagihan, status pembayaran, dan masa garansi bila ada. Baris "Sparepart" tidak ditampilkan jika harga sparepart ke pelanggan Rp0.

#### Scenario: Nota dengan sparepart
- **WHEN** pekerjaan bertarif jasa Rp150.000 dengan harga sparepart ke pelanggan Rp120.000 berstatus "Siap Diambil"
- **THEN** nota memuat "Jasa servis: Rp150.000", "Sparepart: Rp120.000", "Total Tagihan: Rp270.000", dan "Status: Menunggu Pembayaran"

#### Scenario: Nota tanpa sparepart
- **WHEN** pekerjaan bertarif jasa Rp100.000 dengan harga sparepart Rp0 berstatus "Lunas"
- **THEN** nota memuat "Jasa servis: Rp100.000", "Total Tagihan: Rp100.000", dan "Status: LUNAS", tanpa baris "Sparepart"

### Requirement: Harga modal tidak tampil di nota
Sistem MUST NOT menampilkan harga beli sparepart, nama toko, atau rincian pengeluaran teknisi di nota tagihan. Nama item sparepart yang dikaitkan ke pekerjaan boleh ditampilkan tanpa harga.

#### Scenario: Pengeluaran tidak bocor
- **GIVEN** pekerjaan memiliki pengeluaran "Kapasitor 450V" Rp85.000 dari Toko Jaya Elektronik dan harga sparepart ke pelanggan Rp120.000
- **WHEN** pengguna membuka nota tagihan
- **THEN** nota memuat "Kapasitor 450V" dan "Sparepart: Rp120.000", tetapi tidak memuat "Rp85.000" maupun "Toko Jaya Elektronik"

### Requirement: Kirim nota lewat WhatsApp
Sistem SHALL membuka WhatsApp ke nomor pelanggan berisi teks nota setelah pengguna menekan tombol kirim nota. Sistem MUST NOT mengirim nota tanpa tindakan pengguna. Nota tersedia untuk pekerjaan berstatus "Siap Diambil" atau "Lunas".

#### Scenario: Nota untuk pekerjaan yang belum selesai
- **WHEN** pengguna membuka pekerjaan berstatus "Dikerjakan"
- **THEN** panel nota tagihan tidak terbuka otomatis dan menampilkan "Nota tersedia setelah pekerjaan siap diambil."
