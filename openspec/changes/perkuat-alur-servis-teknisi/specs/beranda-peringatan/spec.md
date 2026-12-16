# Spec Delta

## MODIFIED Requirements

### Requirement: Kartu ringkas beranda
Sistem SHALL menampilkan kartu "Pekerjaan aktif" (jumlah pekerjaan berstatus Diterima, Dikerjakan, atau Menunggu Sparepart) dan "Belum dibayar" (total tagihan pekerjaan berstatus Siap Diambil).

#### Scenario: Ringkasan beranda
- **WHEN** ada 1 pekerjaan Diterima, 1 pekerjaan Menunggu Sparepart, dan 1 pekerjaan Siap Diambil bertarif jasa Rp300.000 dengan harga sparepart Rp120.000
- **THEN** Beranda menampilkan "Pekerjaan aktif 2" dan "Belum dibayar Rp420.000"

### Requirement: Peringatan piutang
Sistem SHALL menampilkan peringatan untuk pekerjaan berstatus Siap Diambil yang belum lunas ≥ 3 hari sejak tanggal selesai, dengan nominal sebesar total tagihan.

#### Scenario: Piutang 5 hari
- **WHEN** servis kulkas Pak Budi siap diambil 5 hari lalu dan belum dibayar dengan total tagihan Rp300.000
- **THEN** Beranda menampilkan "Servis Kulkas Pak Budi selesai 5 hari lalu, belum dibayar Rp300.000."

### Requirement: Peringatan margin tipis
Sistem SHALL memperingatkan pekerjaan yang belum batal dan punya pengeluaran dengan untung kurang dari 20% total tagihan.

#### Scenario: Margin tipis
- **WHEN** servis HP Andi bertarif jasa Rp200.000 tanpa harga sparepart punya pengeluaran Rp180.000
- **THEN** Beranda menampilkan "Servis HP Andi: sparepart Rp180.000, tagihan Rp200.000, untung hanya Rp20.000."

#### Scenario: Sparepart ditagihkan tidak dianggap margin tipis
- **WHEN** servis HP Andi bertarif jasa Rp200.000 dengan harga sparepart Rp200.000 punya pengeluaran Rp180.000
- **THEN** Beranda tidak menampilkan peringatan margin untuk pekerjaan itu
