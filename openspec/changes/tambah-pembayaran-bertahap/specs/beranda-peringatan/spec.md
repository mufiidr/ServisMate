# Spec Delta

## MODIFIED Requirements

### Requirement: Kartu ringkas beranda
Sistem SHALL menampilkan kartu "Pekerjaan aktif" (jumlah pekerjaan berstatus Diterima, Dikerjakan, atau Menunggu Sparepart) dan "Belum dibayar" (jumlah sisa tagihan pekerjaan berstatus Siap Diambil).

#### Scenario: Ringkasan beranda
- **WHEN** ada 1 pekerjaan Diterima, 1 pekerjaan Menunggu Sparepart, dan 1 pekerjaan Siap Diambil bertarif jasa Rp300.000 dengan harga sparepart Rp120.000 tanpa pembayaran
- **THEN** Beranda menampilkan "Pekerjaan aktif 2" dan "Belum dibayar Rp420.000"

#### Scenario: DP mengurangi angka belum dibayar
- **WHEN** pekerjaan Siap Diambil bertotal tagihan Rp420.000 sudah menerima DP Rp100.000
- **THEN** Beranda menampilkan "Belum dibayar Rp320.000"

### Requirement: Peringatan piutang
Sistem SHALL menampilkan peringatan untuk pekerjaan berstatus Siap Diambil yang sisa tagihannya lebih dari Rp0 dan sudah ≥ 3 hari sejak tanggal selesai, dengan nominal sebesar sisa tagihan.

#### Scenario: Piutang 5 hari
- **WHEN** servis kulkas Pak Budi siap diambil 5 hari lalu dengan total tagihan Rp300.000 tanpa pembayaran
- **THEN** Beranda menampilkan "Servis Kulkas Pak Budi selesai 5 hari lalu, belum dibayar Rp300.000."

#### Scenario: Piutang setelah DP
- **WHEN** servis kulkas Pak Budi siap diambil 5 hari lalu dengan total tagihan Rp300.000 dan DP Rp100.000
- **THEN** Beranda menampilkan "Servis Kulkas Pak Budi selesai 5 hari lalu, belum dibayar Rp200.000."

#### Scenario: Sudah dibayar penuh tanpa ditandai lunas
- **WHEN** pekerjaan Siap Diambil 5 hari lalu bersisa tagihan Rp0
- **THEN** Beranda tidak menampilkan peringatan piutang untuk pekerjaan itu
