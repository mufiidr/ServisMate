# Spec Delta

## Purpose

Mencatat DP dan pembayaran bertahap dari pelanggan per pekerjaan servis, sehingga sisa tagihan dan piutang selalu sesuai dengan uang yang benar-benar sudah diterima.

## ADDED Requirements

### Requirement: Catat pembayaran pekerjaan
Sistem SHALL memungkinkan pengguna mencatat pembayaran (DP atau cicilan) untuk pekerjaan yang belum Lunas atau Batal, berisi nominal rupiah bulat > 0, metode bayar, dan tanggal (default hari ini). Setiap pembayaran MUST tersimpan sebagai pemasukan kategori "Ongkos Servis" yang dikaitkan ke pekerjaan itu.

#### Scenario: Catat DP
- **WHEN** pekerjaan "Servis Kulkas Pak Budi" berstatus "Dikerjakan" dengan total tagihan Rp270.000, lalu pengguna menekan "Catat Pembayaran", mengisi Rp100.000 dengan metode "Tunai", dan menekan "Simpan Pembayaran"
- **THEN** Riwayat menampilkan pemasukan Rp100.000 "Ongkos Servis" untuk pekerjaan itu dan detail pekerjaan menampilkan "Sudah dibayar Rp100.000"

#### Scenario: Nominal nol ditolak
- **WHEN** pengguna menyimpan pembayaran Rp0
- **THEN** sistem menolak dan menampilkan "Nominal harus lebih dari 0"

#### Scenario: Pekerjaan lunas tidak bisa menerima pembayaran
- **WHEN** pekerjaan berstatus "Lunas" atau "Batal" dibuka
- **THEN** tombol "Catat Pembayaran" tidak ditampilkan

### Requirement: Sisa tagihan
Sistem SHALL menghitung sudah dibayar sebagai jumlah pemasukan yang dikaitkan ke pekerjaan, dan sisa tagihan sebagai total tagihan dikurangi sudah dibayar. Detail pekerjaan MUST menampilkan "Sudah dibayar" dan "Sisa tagihan" bila sudah ada pembayaran.

#### Scenario: Sisa setelah DP
- **WHEN** pekerjaan bertotal tagihan Rp270.000 sudah menerima pembayaran Rp100.000
- **THEN** detail pekerjaan menampilkan "Sudah dibayar Rp100.000" dan "Sisa tagihan Rp170.000"

#### Scenario: Belum ada pembayaran
- **WHEN** pekerjaan bertotal tagihan Rp270.000 belum menerima pembayaran
- **THEN** detail pekerjaan tidak menampilkan baris "Sudah dibayar"

### Requirement: Pembayaran tidak melebihi sisa
Sistem MUST menolak pembayaran yang nominalnya lebih besar dari sisa tagihan.

#### Scenario: Bayar lebih dari sisa
- **WHEN** sisa tagihan Rp170.000 dan pengguna mencatat pembayaran Rp200.000
- **THEN** sistem menolak dan menampilkan "Pembayaran melebihi sisa tagihan Rp170.000"

#### Scenario: Tagihan masih nol
- **WHEN** pekerjaan bertotal tagihan Rp0 dan pengguna mencatat pembayaran Rp50.000
- **THEN** sistem menolak dan menampilkan "Isi tarif jasa atau harga sparepart dulu sebelum mencatat pembayaran"

### Requirement: Lunas otomatis saat sisa habis
Jika pembayaran membuat sisa tagihan Rp0 dan status pekerjaan "Siap Diambil", sistem SHALL mengubah status menjadi "Lunas" tanpa mencatat pemasukan tambahan. Pada status sebelum "Siap Diambil", status tidak berubah.

#### Scenario: Pelunasan saat barang diambil
- **WHEN** pekerjaan "Siap Diambil" bersisa tagihan Rp170.000 menerima pembayaran Rp170.000
- **THEN** status menjadi "Lunas" dan total pemasukan pekerjaan itu Rp270.000

#### Scenario: Lunas di muka
- **WHEN** pekerjaan "Dikerjakan" bersisa tagihan Rp270.000 menerima pembayaran Rp270.000
- **THEN** status tetap "Dikerjakan" dan detail pekerjaan menampilkan "Sisa tagihan Rp0"

### Requirement: Tagihan tidak lebih kecil dari yang sudah dibayar
Sistem MUST menolak perubahan tarif jasa atau harga sparepart yang membuat total tagihan lebih kecil dari jumlah yang sudah dibayar.

#### Scenario: Turunkan tarif di bawah DP
- **WHEN** pekerjaan sudah menerima pembayaran Rp100.000 dan pengguna mengubah tarif jasa menjadi Rp80.000 dengan harga sparepart Rp0
- **THEN** sistem menolak dan menampilkan "Total tagihan tidak boleh lebih kecil dari yang sudah dibayar (Rp100.000)"
