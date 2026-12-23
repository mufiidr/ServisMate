# Spec Delta

## ADDED Requirements

### Requirement: Ringkasan mingguan membaca semua catatan
Penyusunan ringkasan mingguan MUST membaca seluruh pekerjaan dan transaksi semua pengguna, tidak berhenti pada batas baris per permintaan database.

#### Scenario: Lebih dari 1.000 transaksi
- **GIVEN** seluruh pengguna bersama-sama punya 1.500 transaksi
- **WHEN** ringkasan mingguan disusun
- **THEN** ke-1.500 transaksi ikut dihitung
