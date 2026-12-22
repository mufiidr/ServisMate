# Spec Delta

## MODIFIED Requirements

### Requirement: Ambil pribadi tidak terkait pekerjaan
Transaksi berkategori "Ambil Pribadi", yang tampil sebagai "Keperluan Pribadi", MUST tidak dikaitkan ke pekerjaan. Pilihan "Untuk pekerjaan" disembunyikan saat kategori ini dipilih, dan server menolak bila tetap dikirim.

#### Scenario: Pilihan pekerjaan disembunyikan
- **WHEN** pengguna memilih kategori "Keperluan Pribadi" di Catat Cepat
- **THEN** pilihan "Untuk pekerjaan (opsional)" tidak ditampilkan

#### Scenario: Server menolak kaitan pekerjaan
- **WHEN** permintaan simpan transaksi "Ambil Pribadi" menyertakan pekerjaan
- **THEN** sistem menolak dan menampilkan "Keperluan pribadi tidak bisa dikaitkan ke pekerjaan"
