# Spec Delta

## Purpose

Memastikan teknisi tetap bisa mencatat pengeluaran saat tidak ada internet, dan catatan itu sampai ke database tepat satu kali di akun yang benar.

## ADDED Requirements

### Requirement: Catatan disimpan di HP saat tidak ada internet
Bila catatan teks tidak bisa dikirim karena internet terputus, aplikasi SHALL menyimpannya di HP, mengosongkan kotak isian, dan menampilkannya dengan tanda "Menunggu internet". Catatan MUST tetap ada setelah halaman dimuat ulang atau aplikasi ditutup. Bila penyimpanan di HP gagal, teks MUST tetap ada di kotak isian bersama pesan gagal.

#### Scenario: Mengirim saat offline
- **WHEN** pengguna mengirim "beli kapasitor 15 ribu buat kulkas Pak Budi" dari tab Ketik/Suara saat HP offline
- **THEN** pesan "Internet terputus. Catatan disimpan di HP ini dan dikirim otomatis saat online." tampil dan catatan itu terlihat dengan tanda "Menunggu internet"

#### Scenario: Internet putus di tengah pengiriman
- **WHEN** catatan sudah dikirim tetapi internet putus sebelum jawaban diterima
- **THEN** catatan masuk daftar tunggu dan dikirim ulang tanpa menghasilkan transaksi kedua

#### Scenario: Aplikasi ditutup
- **GIVEN** ada satu catatan yang menunggu
- **WHEN** aplikasi ditutup lalu dibuka lagi saat masih offline
- **THEN** catatan itu masih tampil dengan tanda "Menunggu internet"

#### Scenario: HP menolak menyimpan
- **WHEN** penyimpanan di HP penuh atau tidak tersedia
- **THEN** pesan "Catatan belum tersimpan. Jangan tutup halaman ini, lalu coba lagi saat online." tampil dan teks masih ada di kotak isian

### Requirement: Catatan terkirim sendiri saat online
Selama aplikasi terbuka dan online, catatan yang menunggu SHALL dikirim otomatis satu per satu dari yang paling lama, tanpa menunggu pengguna menekan apa pun. Pengiriman MUST melewati agen dan aturan otonomi yang sama dengan catatan biasa. Setelah selesai, aplikasi SHALL memberi tahu jumlah catatan yang terkirim.

#### Scenario: Internet kembali
- **GIVEN** dua catatan menunggu dan aplikasi sedang terbuka
- **WHEN** HP kembali online
- **THEN** keduanya diproses asisten, hilang dari daftar tunggu, dan pesan "2 catatan offline sudah terkirim." tampil

#### Scenario: Asisten ragu
- **WHEN** catatan offline cocok dengan dua pekerjaan aktif
- **THEN** transaksi disimpan sebagai draf dan pertanyaannya tampil di Beranda

#### Scenario: Nominal besar
- **WHEN** catatan offline bernilai Rp1.500.000
- **THEN** transaksi menunggu konfirmasi pengguna dan tidak disimpan otomatis sebagai final

### Requirement: Satu catatan menjadi paling banyak satu transaksi
Pengiriman ulang catatan yang sama MUST NOT membuat transaksi kedua, termasuk saat jawaban pertama tidak sampai ke HP atau aplikasi terbuka di dua tab.

#### Scenario: Jawaban pertama hilang
- **GIVEN** catatan sudah tersimpan di database tetapi HP tidak menerima jawabannya
- **WHEN** catatan yang sama dikirim ulang
- **THEN** jumlah transaksi tidak bertambah dan catatan hilang dari daftar tunggu

#### Scenario: Penyimpanan berhenti di tengah jalan
- **GIVEN** transaksi sudah dibuat tetapi rincian atau pertanyaannya gagal disimpan
- **WHEN** catatan yang sama dikirim ulang
- **THEN** hasil akhirnya satu transaksi lengkap dengan rincian dan pertanyaannya

#### Scenario: Dua catatan berisi sama
- **WHEN** pengguna sengaja menulis "beli timah 20 ribu" dua kali saat offline
- **THEN** keduanya diproses sebagai catatan yang berbeda

### Requirement: Tanggal mengikuti saat ditulis
Tanggal transaksi dari catatan offline SHALL dihitung dari waktu catatan ditulis, dalam zona waktu Indonesia Barat. Bila waktu di HP lebih maju daripada server, waktu server yang dipakai.

#### Scenario: Terkirim keesokan harinya
- **WHEN** "beli IC 45 ribu" ditulis offline pada 24 Des 2026 dan terkirim pada 25 Des 2026
- **THEN** transaksinya bertanggal 24 Des 2026

#### Scenario: Jam HP salah
- **WHEN** jam HP menunjukkan 1 Jan 2030 dan catatan terkirim pada 25 Des 2026
- **THEN** transaksinya bertanggal 25 Des 2026

### Requirement: Catatan masuk ke akun penulisnya
Setiap catatan tertunda MUST terikat pada akun yang menulisnya. Server MUST menolak catatan yang penulisnya berbeda dari akun yang sedang masuk. Isi catatan milik akun lain MUST NOT ditampilkan. Akun tamu yang dibuatkan akun SHALL tetap memiliki catatan tertundanya.

#### Scenario: Berganti akun
- **GIVEN** akun A punya satu catatan yang menunggu lalu keluar
- **WHEN** akun B masuk di HP yang sama saat online
- **THEN** catatan akun A tidak tampil dan tidak masuk ke akun B

#### Scenario: Akun penulis masuk lagi
- **WHEN** akun A masuk lagi di HP yang sama saat online
- **THEN** catatannya terkirim ke akun A

#### Scenario: Tamu membuat akun
- **GIVEN** tamu punya satu catatan yang menunggu
- **WHEN** tamu membuat akun dari halaman Akun
- **THEN** catatan itu terkirim ke akun tersebut

### Requirement: Catatan yang belum berhasil tidak hilang
Catatan SHALL hanya dihapus dari HP setelah server menyatakan sudah tercatat atau pengguna menghapusnya sendiri. Bila server sibuk, gangguan, atau sesi habis, pengiriman MUST berhenti dan dicoba lagi kemudian. Bila asisten tidak memahami isinya, catatan MUST ditandai "Belum dipahami asisten" dan tidak dikirim ulang otomatis.

#### Scenario: Server AI sibuk
- **GIVEN** tiga catatan menunggu
- **WHEN** pengiriman catatan pertama dijawab bahwa server AI sedang sibuk
- **THEN** ketiganya tetap menunggu dan tombol "Kirim sekarang" tersedia

#### Scenario: Catatan tidak dipahami
- **WHEN** asisten tidak memahami catatan "beli itu tadi"
- **THEN** catatan bertanda "Belum dipahami asisten" dengan pilihan "Perbaiki" dan "Hapus", dan catatan berikutnya tetap diproses

#### Scenario: Memperbaiki catatan
- **WHEN** pengguna menekan "Perbaiki" pada catatan itu
- **THEN** teksnya berpindah ke kotak isian untuk diubah dan dikirim lagi

#### Scenario: Menghapus catatan
- **WHEN** pengguna menekan "Hapus" lalu "Ya, hapus"
- **THEN** catatan hilang dari HP dan tidak pernah dikirim

### Requirement: Catatan tertunda mudah ditemukan
Selama ada catatan tertunda milik akun yang sedang dipakai, halaman aplikasi SHALL menampilkan jumlahnya dan jalan menuju daftarnya.

#### Scenario: Membuka Beranda
- **GIVEN** dua catatan belum terkirim
- **WHEN** pengguna berada di Beranda
- **THEN** "2 catatan belum terkirim" tampil dan membukanya menuju daftar catatan di Catat
