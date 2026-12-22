# Spec Delta

## MODIFIED Requirements

### Requirement: Jejak kerja agen
Sistem SHALL menyimpan setiap langkah agen per transaksi dan menampilkannya berurutan di bawah judul "Langkah Asisten", dengan tanda ✓ untuk langkah selesai dan ? untuk langkah yang menunggu pengguna.

#### Scenario: Lihat jejak
- **WHEN** pengguna membuka detail transaksi hasil agen
- **THEN** tampil daftar langkah seperti "✓ Membaca struk (2 barang, total Rp85.000)" dan "? Menunggu konfirmasi kamu"
