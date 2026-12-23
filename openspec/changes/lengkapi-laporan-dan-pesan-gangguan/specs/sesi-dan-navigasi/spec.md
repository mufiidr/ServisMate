# Spec Delta

## ADDED Requirements

### Requirement: Pesan saat data tidak bisa dibaca
Bila data pengguna tidak bisa dibaca, halaman SHALL menampilkan pesan bahwa layanan sedang gangguan dan catatan yang tersimpan tetap aman, beserta tombol "Coba Lagi". Halaman MUST NOT menampilkan data kosong atau nominal Rp0 seolah catatan tidak ada.

#### Scenario: Membuka Beranda saat gangguan
- **WHEN** pengguna yang punya sesi membuka Beranda saat layanan tidak bisa dihubungi
- **THEN** pesan gangguan dan "Coba Lagi" tampil, bukan "Belum ada pekerjaan servis"

#### Scenario: Membuka detail pekerjaan saat gangguan
- **WHEN** pengguna membuka detail pekerjaan miliknya saat layanan tidak bisa dihubungi
- **THEN** pesan gangguan tampil, bukan "Halaman tidak ditemukan"

### Requirement: Halaman tidak ditemukan
Alamat yang salah dan pekerjaan yang sudah tidak ada SHALL menampilkan pesan "Halaman tidak ditemukan" berbahasa Indonesia dengan tombol menuju Beranda.

#### Scenario: Pekerjaan sudah dihapus
- **WHEN** pengguna membuka tautan pekerjaan yang sudah dihapus
- **THEN** "Halaman tidak ditemukan" dan tombol "Ke Beranda" tampil

### Requirement: Halaman offline memuat ulang sendiri
Halaman offline SHALL menjelaskan bahwa catatan yang tersimpan aman dan data dimuat ulang otomatis saat online, lalu melakukannya begitu internet kembali. Aplikasi MUST NOT menjanjikan pencatatan saat offline selama fitur itu belum ada.

#### Scenario: Internet kembali
- **WHEN** halaman offline sedang tampil dan perangkat kembali online
- **THEN** halaman yang semula dibuka dimuat ulang tanpa perlu ditekan
