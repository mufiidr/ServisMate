# Spec Delta

## ADDED Requirements

### Requirement: Mencatat dari halaman offline
Halaman offline SHALL menyediakan kotak untuk mengetik catatan dan menampilkan daftar catatan yang menunggu, bila HP ini terakhir dipakai oleh akun yang masih masuk. Bila tidak ada akun, kotak itu MUST NOT ditampilkan.

#### Scenario: Membuka aplikasi tanpa internet
- **GIVEN** pengguna pernah membuka ServisMate di HP ini dan belum keluar
- **WHEN** pengguna membuka aplikasi saat offline, mengetik "beli IC 45 ribu buat TV Bu Rina", lalu menekan "Simpan di HP"
- **THEN** catatan tampil dengan tanda "Menunggu internet"

#### Scenario: Sudah keluar akun
- **WHEN** halaman offline dibuka setelah pengguna keluar
- **THEN** halaman menampilkan "Kamu sedang offline" tanpa kotak catat

## MODIFIED Requirements

### Requirement: Halaman offline memuat ulang sendiri
Halaman offline SHALL menjelaskan bahwa catatan yang tersimpan aman dan, bila kotak catat tersedia, bahwa catatan baru disimpan di HP dan dikirim otomatis saat online. Begitu internet kembali, halaman yang semula dibuka SHALL dimuat ulang sendiri, kecuali kotak catat sedang berisi teks yang belum disimpan.

#### Scenario: Internet kembali
- **WHEN** halaman offline sedang tampil dengan kotak catat kosong dan perangkat kembali online
- **THEN** halaman yang semula dibuka dimuat ulang tanpa perlu ditekan

#### Scenario: Internet kembali saat mengetik
- **WHEN** kotak catat berisi teks yang belum disimpan dan perangkat kembali online
- **THEN** halaman tidak dimuat ulang, teks tetap ada, dan setelah "Simpan di HP" ditekan halaman dimuat ulang lalu catatannya terkirim
