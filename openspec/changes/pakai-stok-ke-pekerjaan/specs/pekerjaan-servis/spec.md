# Spec Delta

## ADDED Requirements

### Requirement: Modal stok dalam untung pekerjaan
Sistem SHALL mengurangkan modal stok terpakai (jumlah × harga beli dari setiap pemakaian stok) dari untung pekerjaan, di detail pekerjaan, daftar pekerjaan, dan peringatan margin tipis.

#### Scenario: Untung dengan sparepart dari stok
- **WHEN** pekerjaan bertotal tagihan Rp250.000 punya pengeluaran terkait Rp50.000 dan pemakaian stok Rp30.000
- **THEN** detail pekerjaan menampilkan "Untung Rp170.000"

#### Scenario: Margin tipis karena stok
- **WHEN** pekerjaan Servis HP Andi bertotal tagihan Rp200.000 tanpa pengeluaran terkait punya pemakaian stok Rp180.000
- **THEN** Beranda menampilkan peringatan margin "Servis HP Andi: sparepart Rp180.000, tagihan Rp200.000, untung hanya Rp20.000."
