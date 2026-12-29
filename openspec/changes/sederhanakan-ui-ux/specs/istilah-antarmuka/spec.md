# Spec Delta

## Purpose

Menjaga teks dan kontrol di semua layar memakai istilah sehari-hari yang sama, sehingga teknisi langsung paham tanpa mengenal istilah teknis atau akuntansi.

## ADDED Requirements

### Requirement: Istilah umum di layar
Teks yang dilihat pengguna SHALL memakai istilah baku di scenario berikut, dan istilah lamanya MUST NOT tampil. Nama fitur di spec lain, seperti "Catat Cepat", adalah nama internal dan tampil dengan istilah baku.

#### Scenario: Istilah asisten
- **WHEN** pengguna membuka kartu pertanyaan, rincian transaksi, atau Pengaturan
- **THEN** layar memakai "Asisten ServisMate", "Langkah Asisten", dan "Toko yang Dikenali", bukan "Agen ServisMate", "Jejak kerja agen", dan "Aturan Agen"

#### Scenario: Istilah pencatatan
- **WHEN** pengguna membuka halaman Catat
- **THEN** pilihannya bertuliskan "Foto Struk", "Ketik/Suara", dan "Isi Manual"

#### Scenario: Istilah laporan
- **WHEN** pengguna membuka laporan dari Riwayat
- **THEN** layar memakai "Laporan untuk Pinjaman", "Laporan Uang Masuk & Keluar", "Perkiraan untung", "Belum dibayar pelanggan", dan "Buat Ringkasan Otomatis"

#### Scenario: Istilah detail pekerjaan
- **WHEN** pengguna membuka detail pekerjaan
- **THEN** panelnya berjudul "Nota Pelanggan" dan "Garansi Servis", dan data penerimaan memakai "Kelengkapan Barang" dan "Foto Kondisi Barang"

#### Scenario: Istilah lain
- **WHEN** pengguna membuka Beranda, Pengaturan, atau form edit transaksi
- **THEN** layar memakai "Status Pekerjaan", "Pasang ServisMate", "Stok Spare Part", dan "Sudah Dicek", bukan "Progres Pekerjaan", "Pasang di HP (PWA)", "Stok Spare Part Sisa", dan "Sudah Benar"

### Requirement: Sapaan seragam
Teks di dalam aplikasi, termasuk jawaban chatbot, SHALL menyapa pengguna dengan "kamu". Pesan WhatsApp untuk pelanggan MUST tetap memakai "Anda".

#### Scenario: Chatbot menyapa
- **WHEN** pengguna membuka chatbot yang belum berisi obrolan
- **THEN** kalimat pembukanya memakai "kamu" dan tidak memakai "Anda"

#### Scenario: Pesan untuk pelanggan
- **WHEN** pengguna membuka pesan pengingat pengambilan untuk pelanggan
- **THEN** pesan itu tetap menyapa pelanggan dengan "Anda"

### Requirement: Target sentuh minimal
Tombol, tautan mandiri, dan isian di Beranda, Pekerjaan, Riwayat, dan Pengaturan SHALL punya area sentuh setinggi minimal 44 px di layar HP.

#### Scenario: Tombol stok
- **WHEN** pengguna membuka Pengaturan di layar selebar 360 px
- **THEN** tombol tambah dan kurangi stok berukuran minimal 44×44 px
