# Spec Delta

## MODIFIED Requirements

### Requirement: Aturan otonomi ditegakkan server
Sistem MUST menentukan keputusan agen dari fakta, bukan hanya dari klaim model. Yakin berarti tepat satu pekerjaan kandidat, data terbaca jelas, dan ada aturan toko (untuk foto), atau transaksi "Ambil Pribadi" dari chat/suara. Ragu berlaku untuk kondisi lain, termasuk "Ambil Pribadi" dari foto. Berisiko berarti struk ganda atau nominal ≥ Rp1.000.000.

#### Scenario: Yakin, simpan otomatis
- **GIVEN** aturan "Toko Jaya Elektronik → Sparepart" sudah ada dan hanya satu pekerjaan cocok
- **WHEN** struk Toko Jaya Elektronik Rp45.000 terbaca jelas
- **THEN** transaksi tersimpan otomatis dan pengguna melihat pesan bahwa agen sudah mencatatnya

#### Scenario: Ragu, toko baru
- **WHEN** struk dari toko yang belum pernah dicatat dikirim
- **THEN** agen tidak menyimpan final, melainkan menampilkan kartu pertanyaan berisi tebakan pekerjaan dan alasannya

#### Scenario: Berisiko, nominal besar
- **WHEN** struk bernilai Rp1.250.000 dikirim
- **THEN** agen meminta konfirmasi sebelum transaksi dianggap tersimpan

#### Scenario: Model mencoba menyimpan saat ragu
- **WHEN** model memanggil `simpan_transaksi` padahal ada dua pekerjaan kandidat
- **THEN** sistem mengubahnya menjadi kartu pertanyaan

#### Scenario: Yakin, ambil pribadi lewat chat
- **WHEN** pengguna mengirim "ambil 50 ribu buat makan"
- **THEN** pengeluaran Rp50.000 kategori "Ambil Pribadi" tanpa pekerjaan tersimpan otomatis dan pengguna melihat pesan bahwa agen sudah mencatatnya

#### Scenario: Ambil pribadi bernominal besar
- **WHEN** pengguna mengirim "ambil 1,5 juta buat bayar kontrakan"
- **THEN** agen meminta konfirmasi sebelum transaksi dianggap tersimpan

#### Scenario: Model mengaitkan ambil pribadi ke pekerjaan
- **WHEN** model memanggil `simpan_transaksi` berkategori "Ambil Pribadi" dengan satu pekerjaan kandidat
- **THEN** sistem menyimpannya tanpa pekerjaan
