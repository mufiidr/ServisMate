# Spec Delta

## MODIFIED Requirements

### Requirement: Mencatat dari halaman offline
Halaman offline SHALL menyediakan pilihan semua aksi yang bisa dilakukan tanpa internet, dengan "Ketik catatan" terbuka lebih dulu, serta daftar data yang menunggu, bila HP ini terakhir dipakai oleh akun yang masih masuk. Bila tidak ada akun, pilihan itu MUST NOT ditampilkan. Halaman MUST NOT dimuat ulang selama ada form yang sedang terisi.

#### Scenario: Membuka aplikasi tanpa internet
- **GIVEN** pengguna pernah membuka ServisMate di HP ini dan belum keluar
- **WHEN** pengguna membuka aplikasi saat offline, mengetik "beli IC 45 ribu buat TV Bu Rina", lalu menekan "Simpan di HP"
- **THEN** catatan tampil dengan tanda "Menunggu internet"

#### Scenario: Menerima barang tanpa internet
- **WHEN** pengguna memilih "Pekerjaan baru" di halaman offline dan mengisi formnya
- **THEN** pekerjaan masuk daftar tunggu dan bisa dipilih di form pembayaran

#### Scenario: Internet kembali saat mengisi form
- **WHEN** form pekerjaan baru sedang terisi sebagian dan perangkat kembali online
- **THEN** halaman tidak dimuat ulang dan isiannya tetap ada

#### Scenario: Sudah keluar akun
- **WHEN** halaman offline dibuka setelah pengguna keluar
- **THEN** halaman menampilkan "Kamu sedang offline" tanpa pilihan aksi
