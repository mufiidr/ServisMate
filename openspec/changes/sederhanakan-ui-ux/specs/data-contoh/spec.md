# Spec Delta

## ADDED Requirements

### Requirement: Konfirmasi isi ulang data contoh
Bila pengguna sudah punya data, tombol "Isi Ulang Data Contoh" di Pengaturan SHALL meminta konfirmasi sebelum menghapus apa pun. Konfirmasi MUST menyebut bahwa semua pekerjaan, transaksi, stok, dan toko yang dikenali akan dihapus dan tidak bisa dikembalikan.

#### Scenario: Konfirmasi tampil
- **WHEN** pengguna yang sudah punya pekerjaan menekan "Isi Ulang Data Contoh"
- **THEN** sistem menampilkan "Semua pekerjaan, transaksi, stok, dan toko yang dikenali akan dihapus dan diganti data contoh. Data tidak bisa dikembalikan." dengan tombol "Ya, Hapus Semua" dan "Batal", dan belum menghapus data

#### Scenario: Pengguna batal
- **WHEN** pengguna menekan "Batal" pada konfirmasi
- **THEN** semua data tetap ada

#### Scenario: Pengguna setuju
- **WHEN** pengguna menekan "Ya, Hapus Semua"
- **THEN** data lama diganti data contoh

#### Scenario: Belum ada data
- **WHEN** pengguna tanpa pekerjaan, transaksi, stok, dan toko yang dikenali membuka Pengaturan
- **THEN** tombolnya bertuliskan "Isi Data Contoh" dan langsung mengisi data contoh tanpa konfirmasi

### Requirement: Gagal mengisi ulang data contoh
Bila penghapusan data lama gagal, sistem MUST berhenti, tidak menambahkan data contoh, dan memberi tahu pengguna.

#### Scenario: Penghapusan gagal
- **WHEN** salah satu langkah penghapusan data lama gagal
- **THEN** data contoh tidak ditambahkan dan sistem menampilkan "Gagal mengisi ulang data contoh. Sebagian data mungkin sudah terhapus. Coba lagi."
