# Spec Delta

## ADDED Requirements

### Requirement: Akun bersifat opsional
Sistem SHALL menyediakan semua fitur pencatatan bagi tamu. Pembuatan akun MUST bersifat opsional, dan ajakan membuat akun MUST NOT menghalangi fitur apa pun.

#### Scenario: Tamu tidak membuat akun
- **WHEN** tamu menutup ajakan buat akun lalu memakai semua halaman
- **THEN** semua fitur pencatatan berjalan

### Requirement: Masuk dari layar masuk
Tombol "Masuk" di layar masuk SHALL membuka isian "Username atau email" dan "Password" dengan tombol "Masuk" dan "Kembali". Peringatan bahwa catatan di HP ini tidak ikut pindah MUST NOT tampil di sini, karena belum ada catatan. Setelah berhasil, Beranda MUST tampil.

#### Scenario: Masuk di HP baru
- **GIVEN** akun "andi_servis" berisi 3 pekerjaan
- **WHEN** pengguna di HP tanpa sesi menekan "Masuk", mengisi username dan password yang benar, lalu menekan "Masuk"
- **THEN** Beranda tampil dengan data akun "andi_servis" dan tidak ada akun tamu yang dibuat

#### Scenario: Password salah
- **WHEN** pengguna mengisi password yang salah di layar masuk
- **THEN** pesan "Username/email atau password salah." tampil, isian username tetap terisi, dan perangkat tetap tanpa sesi

#### Scenario: Kembali
- **WHEN** pengguna menekan "Kembali" pada form masuk atau daftar
- **THEN** ketiga pilihan awal tampil lagi

### Requirement: Daftar dari layar masuk
Tautan "Belum punya akun? Daftar" SHALL membuka isian "Username" dan "Password" dengan aturan yang sama seperti form "Buat akun", keterangan "Simpan password kamu baik-baik. Lupa password hanya bisa diatur ulang oleh admin.", serta tombol "Buat akun" dan "Kembali". Sistem MUST membuat akun tanpa membuat akun tamu lebih dulu, lalu membuka Beranda dalam keadaan sudah masuk. Pendaftaran yang gagal MUST NOT meninggalkan akun setengah jadi.

#### Scenario: Daftar berhasil
- **WHEN** pengguna tanpa sesi mendaftar dengan username "andi_servis" dan password yang valid
- **THEN** Beranda tampil tanpa ajakan buat akun, dan halaman Akun menampilkan "@andi_servis"

#### Scenario: Username sudah dipakai
- **WHEN** pengguna mendaftar dengan username yang sudah dimiliki orang lain
- **THEN** pesan "Username sudah dipakai." tampil, akun lama tidak berubah, dan tidak ada akun baru yang tersisa

#### Scenario: Akun dibuat tetapi gagal masuk otomatis
- **WHEN** akun berhasil dibuat tetapi langkah masuk otomatis gagal
- **THEN** form "Masuk" tampil dengan pesan "Akun sudah dibuat. Silakan masuk."

### Requirement: Identitas akun di menu desktop
Bagian bawah menu samping desktop SHALL menampilkan tautan ke `/akun` yang menunjukkan siapa yang sedang memakai aplikasi. Bagi pemilik akun, isinya foto profil atau inisial, nama lengkap, dan "@<username>"; bila nama kosong, hanya "@<username>". Bagi tamu, isinya "Tamu" dan "Buat akun". Nama yang panjang MUST terpotong tanpa melebarkan menu. Di mode penyimpanan lokal atau saat identitas belum termuat, isinya "Akun".

#### Scenario: Pemilik akun
- **WHEN** pengguna "andi_servis" dengan nama "Andi Pratama" membuka aplikasi di desktop
- **THEN** menu samping menampilkan foto atau inisial "A", "Andi Pratama", dan "@andi_servis"

#### Scenario: Tamu
- **WHEN** tamu membuka aplikasi di desktop
- **THEN** menu samping menampilkan "Tamu" dan "Buat akun", dan mengetuknya membuka `/akun`

#### Scenario: Identitas gagal dimuat
- **WHEN** profil gagal dibaca
- **THEN** menu samping menampilkan "Akun" dan halaman lain tetap berfungsi

## MODIFIED Requirements

### Requirement: Ajakan buat akun di Beranda
Sistem SHALL menampilkan, hanya bagi tamu yang sudah punya minimal satu pekerjaan atau transaksi, banner "Data kamu belum aman" dengan tautan "Buat akun" ke `/akun` di Beranda, dan popup berjudul "Amankan data kamu" dengan tombol "Buat akun sekarang" (ke `/akun`) dan "Nanti saja". Popup MUST muncul paling banyak sekali per sesi browser. Banner dan popup MUST NOT tampil bagi pengguna yang sudah punya akun.

#### Scenario: Tamu baru tanpa catatan
- **WHEN** tamu yang baru menekan "Coba Tanpa Akun" melihat Beranda kosong
- **THEN** banner dan popup tidak tampil

#### Scenario: Popup muncul setelah ada catatan
- **GIVEN** tamu punya 1 pekerjaan
- **WHEN** ia membuka Beranda pertama kali dalam satu sesi browser
- **THEN** popup "Amankan data kamu" tampil dengan tombol "Buat akun sekarang" dan "Nanti saja"

#### Scenario: Nanti saja
- **WHEN** tamu menekan "Nanti saja" lalu membuka Beranda lagi di sesi browser yang sama
- **THEN** popup tidak muncul lagi, tetapi banner "Data kamu belum aman" tetap tampil

#### Scenario: Pengguna sudah punya akun
- **WHEN** pengguna yang sudah masuk membuka Beranda
- **THEN** popup dan banner ajakan tidak tampil

### Requirement: Keluar dari akun
Sistem SHALL menampilkan tombol "Keluar" bagi pengguna yang sudah masuk. Sebelum keluar, sistem MUST meminta konfirmasi dengan teks "Setelah keluar, HP ini kembali kosong sampai kamu masuk lagi. Lanjutkan?" dan tombol "Ya, keluar" serta "Batal". Setelah keluar, layar masuk MUST tampil dan sistem MUST NOT membuat akun tamu baru.

#### Scenario: Keluar
- **GIVEN** pengguna masuk sebagai "andi_servis" dengan 3 pekerjaan
- **WHEN** ia menekan "Keluar" lalu "Ya, keluar"
- **THEN** layar masuk tampil, data akun "andi_servis" tetap utuh, dan tombol kembali di browser tidak membuka datanya lagi

#### Scenario: Batal keluar
- **WHEN** pengguna menekan "Keluar" lalu "Batal"
- **THEN** ia tetap masuk sebagai "andi_servis"

## REMOVED Requirements

### Requirement: Sesi anonim tetap bawaan
**Reason**: Sesi tamu kini dibuat atas pilihan pengguna di layar masuk.
**Migration**: Sifat opsional akun dipertahankan di requirement "Akun bersifat opsional".
