# Spec Delta

## MODIFIED Requirements

### Requirement: Navigasi seragam
Sistem SHALL menampilkan navigasi bawah yang sama di semua halaman, berisi menu "Beranda", "Catat", "Pekerjaan", "Riwayat", dan "Pengaturan", dengan menu aktif ditandai.

#### Scenario: Pindah halaman
- **WHEN** pengguna membuka halaman Riwayat
- **THEN** navigasi bawah tetap berisi lima menu yang sama dan "Riwayat" ditandai aktif

#### Scenario: Layar sempit
- **WHEN** aplikasi dibuka di layar selebar 360 px
- **THEN** kelima nama menu tampil utuh dalam satu baris dan tidak saling menimpa

## ADDED Requirements

### Requirement: Tombol chatbot tidak menutupi isi
Di layar HP, tombol pembuka chatbot SHALL berada di header, di sebelah tombol akun, dan MUST NOT menutupi isi halaman atau navigasi.

#### Scenario: Buka chatbot dari header
- **WHEN** pengguna menekan tombol chatbot di header pada halaman mana pun
- **THEN** jendela Asisten AI terbuka

#### Scenario: Menggulir halaman
- **WHEN** pengguna menggulir Riwayat di layar 360×800
- **THEN** tidak ada tombol di dalam isi halaman yang tertutup tombol chatbot
