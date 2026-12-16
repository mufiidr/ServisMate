# Spec Delta

## ADDED Requirements

### Requirement: Peringatan lewat janji selesai
Sistem SHALL menampilkan peringatan untuk pekerjaan berstatus Diterima, Dikerjakan, atau Menunggu Sparepart yang janji selesainya sudah lewat dari hari ini.

#### Scenario: Lewat janji 2 hari
- **WHEN** hari ini 15 Des 2026 dan servis TV LED Bu Rina berstatus "Dikerjakan" dengan janji selesai 13 Des 2026
- **THEN** Beranda menampilkan "Servis TV LED Bu Rina lewat janji 2 hari (janji 13 Des 2026)."

#### Scenario: Janji hari ini belum diperingatkan
- **WHEN** janji selesai pekerjaan berstatus "Dikerjakan" adalah hari ini
- **THEN** Beranda tidak menampilkan peringatan janji untuk pekerjaan itu

#### Scenario: Pekerjaan sudah siap diambil
- **WHEN** pekerjaan berjanji selesai kemarin sudah berstatus "Siap Diambil"
- **THEN** Beranda tidak menampilkan peringatan janji untuk pekerjaan itu

### Requirement: Peringatan barang belum diambil
Sistem SHALL menampilkan peringatan untuk pekerjaan berstatus Siap Diambil yang sudah ≥ 30 hari sejak tanggal selesai, dengan tombol "Ingatkan via WA" bila no. HP pelanggan terisi.

#### Scenario: Barang 30 hari belum diambil
- **WHEN** servis Kulkas Pak Budi siap diambil 30 hari lalu dan no. HP pelanggan terisi
- **THEN** Beranda menampilkan "Kulkas Pak Budi belum diambil 30 hari." dengan tombol "Ingatkan via WA"

#### Scenario: Tanpa no. HP
- **WHEN** pekerjaan Siap Diambil 30 hari lalu tidak punya no. HP pelanggan
- **THEN** Beranda menampilkan peringatan tanpa tombol "Ingatkan via WA"

#### Scenario: Belum 30 hari
- **WHEN** pekerjaan siap diambil 10 hari lalu
- **THEN** Beranda tidak menampilkan peringatan barang belum diambil untuk pekerjaan itu
