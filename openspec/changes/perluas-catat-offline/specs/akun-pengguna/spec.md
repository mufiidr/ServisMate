# Spec Delta

## ADDED Requirements

### Requirement: Salinan pilihan dihapus saat keluar
Salinan pekerjaan, stok, dan kategori di HP MUST dihapus saat pengguna keluar, dan MUST NOT ditampilkan ke akun lain.

#### Scenario: Berganti akun di HP yang sama
- **GIVEN** akun A punya pekerjaan Kulkas Pak Budi
- **WHEN** akun A keluar, akun B masuk, lalu HP offline
- **THEN** Kulkas Pak Budi tidak ada di pilihan pekerjaan akun B
