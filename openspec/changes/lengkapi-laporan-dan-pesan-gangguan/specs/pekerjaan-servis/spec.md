# Spec Delta

## ADDED Requirements

### Requirement: Cari pekerjaan
Halaman Pekerjaan SHALL menyediakan pencarian berdasarkan nama pelanggan, perangkat, atau merek dan tipe, tanpa membedakan huruf besar dan kecil. Pencarian berlaku di dalam filter yang sedang dipilih.

#### Scenario: Cari pelanggan
- **WHEN** ada pekerjaan "Servis HP Andi" dan "Servis TV Bu Rina" lalu pengguna mencari "andi hp"
- **THEN** hanya "Servis HP Andi" yang tampil

#### Scenario: Pekerjaan ada di filter lain
- **WHEN** pekerjaan "Servis HP Andi" sudah Lunas dan pengguna mencari "andi" pada filter "Aktif"
- **THEN** halaman menampilkan "Tidak ada yang cocok dengan “andi”" dan pilihan "Cari di semua pekerjaan"

### Requirement: Jadwal ambil di kartu pekerjaan
Kartu pekerjaan SHALL menampilkan jadwal ambil di baris tersendiri, terpisah dari tanggal masuk dan untung.

#### Scenario: Layar sempit
- **WHEN** pekerjaan dengan jadwal ambil ditampilkan di lebar 360 px
- **THEN** tanggal masuk, untung, dan jadwal ambil masing-masing terbaca dalam satu baris
