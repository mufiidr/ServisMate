# Spec Delta

## ADDED Requirements

### Requirement: Filter utang toko di Riwayat
Sistem SHALL menyediakan filter "Utang Toko" di Riwayat yang hanya menampilkan pengeluaran tempo yang belum dilunasi, diurutkan dari yang paling lama.

#### Scenario: Filter utang
- **WHEN** ada dua pengeluaran tempo belum lunas, satu tempo yang sudah lunas, dan satu pengeluaran biasa, lalu pengguna memilih filter "Utang Toko"
- **THEN** Riwayat hanya menampilkan dua pengeluaran tempo yang belum lunas, yang paling lama di atas

#### Scenario: Tidak ada utang
- **WHEN** pengguna memilih filter "Utang Toko" dan tidak ada utang
- **THEN** Riwayat menampilkan "Tidak ada utang ke toko."
