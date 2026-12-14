# Spec Delta

## Purpose

Menyimpan pekerjaan servis teknisi beserta statusnya, dan menghitung untung bersih tiap pekerjaan dari tarif jasa dikurangi pengeluaran yang dikaitkan.

## ADDED Requirements

### Requirement: Membuat pekerjaan servis
Sistem SHALL memungkinkan pengguna membuat pekerjaan dengan nama pelanggan (wajib), no. HP, perangkat (wajib), kerusakan, dan tarif jasa dalam rupiah bulat ≥ 0. Pekerjaan baru berstatus "Dikerjakan".

#### Scenario: Simpan pekerjaan baru
- **WHEN** pengguna mengisi pelanggan "Bu Rina", perangkat "TV LED 32 inci", kerusakan "Mati total, bagian power", tarif Rp150.000 lalu menekan "Simpan Pekerjaan"
- **THEN** pekerjaan tersimpan dengan status "Dikerjakan" dan muncul di daftar Pekerjaan

#### Scenario: Data wajib kosong
- **WHEN** pengguna menyimpan tanpa nama pelanggan
- **THEN** sistem menolak dan menampilkan "Nama pelanggan wajib diisi"

### Requirement: Status pekerjaan
Sistem SHALL mendukung status berurutan "Dikerjakan" → "Selesai" → "Dibayar". Saat ditandai "Selesai", sistem MUST mencatat tanggal selesai. Saat ditandai "Dibayar", sistem MUST mencatat pemasukan sebesar tarif jasa yang dikaitkan ke pekerjaan tersebut.

#### Scenario: Tandai dibayar
- **WHEN** pekerjaan berstatus "Selesai" dengan tarif Rp300.000 ditandai "Dibayar"
- **THEN** status menjadi "Dibayar" dan Riwayat menampilkan pemasukan Rp300.000 untuk pekerjaan itu

### Requirement: Untung per pekerjaan
Sistem SHALL menghitung untung pekerjaan sebagai tarif jasa dikurangi total pengeluaran yang dikaitkan ke pekerjaan itu, lalu menampilkannya di detail dan daftar pekerjaan. Nilai negatif ditampilkan sebagai rugi.

#### Scenario: Pekerjaan untung
- **WHEN** pekerjaan bertarif Rp150.000 memiliki pengeluaran Rp85.000
- **THEN** detail pekerjaan menampilkan "Untung Rp65.000"

#### Scenario: Pekerjaan rugi
- **WHEN** pekerjaan bertarif Rp100.000 memiliki pengeluaran Rp130.000
- **THEN** detail pekerjaan menampilkan "Rugi Rp30.000"
