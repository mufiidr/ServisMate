# Spec Delta

## MODIFIED Requirements

### Requirement: Isi nota tagihan
Sistem SHALL menyusun nota tagihan berisi nama pelanggan, perangkat, kerusakan, rincian "Jasa servis" dan "Sparepart" sebagai harga jual, total tagihan, status pembayaran, dan masa garansi bila ada. Baris "Sparepart" tidak ditampilkan jika harga sparepart ke pelanggan Rp0. Bila sudah ada pembayaran tetapi belum lunas, nota MUST memuat "Sudah dibayar" dan "Sisa".

#### Scenario: Nota dengan sparepart
- **WHEN** pekerjaan bertarif jasa Rp150.000 dengan harga sparepart ke pelanggan Rp120.000 berstatus "Siap Diambil" tanpa pembayaran
- **THEN** nota memuat "Jasa servis: Rp150.000", "Sparepart: Rp120.000", "Total Tagihan: Rp270.000", dan "Status: Menunggu Pembayaran"

#### Scenario: Nota tanpa sparepart
- **WHEN** pekerjaan bertarif jasa Rp100.000 dengan harga sparepart Rp0 berstatus "Lunas"
- **THEN** nota memuat "Jasa servis: Rp100.000", "Total Tagihan: Rp100.000", dan "Status: LUNAS", tanpa baris "Sparepart"

#### Scenario: Nota setelah DP
- **WHEN** pekerjaan bertotal tagihan Rp270.000 berstatus "Siap Diambil" sudah menerima DP Rp100.000
- **THEN** nota memuat "Total Tagihan: Rp270.000", "Sudah dibayar: Rp100.000", "Sisa: Rp170.000", dan "Status: Menunggu Pelunasan"
