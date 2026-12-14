# Spec Delta

## Purpose

Beranda yang langsung memberi tahu teknisi pekerjaan yang sedang berjalan, uang yang belum masuk, dan masalah yang perlu ditindaklanjuti.

## ADDED Requirements

### Requirement: Kartu ringkas beranda
Sistem SHALL menampilkan kartu "Pekerjaan aktif" (jumlah pekerjaan berstatus Dikerjakan) dan "Belum dibayar" (total tarif pekerjaan berstatus Selesai).

#### Scenario: Ringkasan beranda
- **WHEN** ada 2 pekerjaan Dikerjakan dan 1 pekerjaan Selesai bertarif Rp300.000
- **THEN** Beranda menampilkan "Pekerjaan aktif 2" dan "Belum dibayar Rp300.000"

### Requirement: Peringatan piutang
Sistem SHALL menampilkan peringatan untuk pekerjaan berstatus Selesai yang belum dibayar ≥ 3 hari sejak tanggal selesai.

#### Scenario: Piutang 5 hari
- **WHEN** servis kulkas Pak Budi selesai 5 hari lalu dan belum dibayar Rp300.000
- **THEN** Beranda menampilkan "Servis Kulkas Pak Budi selesai 5 hari lalu, belum dibayar Rp300.000."

### Requirement: Peringatan margin tipis
Sistem SHALL memperingatkan pekerjaan yang punya pengeluaran dengan untung kurang dari 20% tarif.

#### Scenario: Margin tipis
- **WHEN** servis HP Andi bertarif Rp200.000 punya pengeluaran Rp180.000
- **THEN** Beranda menampilkan "Servis HP Andi: sparepart Rp180.000, tarif Rp200.000, untung hanya Rp20.000."

### Requirement: Peringatan tren biaya
Sistem SHALL memperingatkan jika pengeluaran kategori Sparepart 7 hari terakhir naik ≥ 30% dibanding 7 hari sebelumnya, dengan syarat periode sebelumnya > Rp0.

#### Scenario: Biaya naik
- **WHEN** sparepart 7 hari lalu–kemarin Rp140.000 dan 7 hari sebelumnya Rp100.000
- **THEN** Beranda menampilkan "Pengeluaran sparepart minggu ini naik 40%."
