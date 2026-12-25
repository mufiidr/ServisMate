# Spec Delta

## ADDED Requirements

### Requirement: Peringatan catatan tertunda sebelum keluar
Bila masih ada catatan tertunda milik akun yang sedang dipakai, konfirmasi keluar SHALL menyebut jumlahnya dan menjelaskan bahwa catatan itu baru terkirim setelah akun yang sama masuk lagi di HP ini.

#### Scenario: Keluar dengan catatan tertunda
- **GIVEN** dua catatan belum terkirim
- **WHEN** pengguna menekan "Keluar"
- **THEN** konfirmasi menampilkan "2 catatan belum terkirim. Catatan itu baru terkirim setelah kamu masuk lagi di HP ini."

#### Scenario: Keluar tanpa catatan tertunda
- **WHEN** pengguna menekan "Keluar" dan tidak ada catatan tertunda
- **THEN** konfirmasi keluar tampil seperti biasa
