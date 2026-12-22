# Spec Delta

## Purpose

Memberi pengguna yang sudah punya akun halaman profil untuk melengkapi biodata, menambahkan email terverifikasi, masuk dengan username atau email, dan mengelola username, password, serta foto profil, sementara aplikasi tetap bisa dipakai tanpa login.

## ADDED Requirements

### Requirement: Halaman profil
Sistem SHALL menampilkan halaman profil di `/akun` bagi pengguna yang sudah masuk, berisi foto profil (atau inisial bila belum ada foto), nama lengkap (atau username bila nama kosong), "@<username>", bagian "Biodata", bagian "Email", bagian "Keamanan" (ganti username dan ganti password), dan tombol "Keluar". Pengguna anonim di `/akun` MUST tetap melihat form "Buat akun" dan "Masuk".

#### Scenario: Pengguna yang sudah masuk membuka Akun
- **WHEN** pengguna "andi_servis" yang sudah masuk membuka `/akun`
- **THEN** halaman menampilkan "@andi_servis", bagian "Biodata", "Email", "Keamanan", dan tombol "Keluar", tanpa form "Buat akun"

#### Scenario: Pengguna anonim membuka Akun
- **WHEN** pengguna anonim membuka `/akun`
- **THEN** form "Buat akun" dengan isian "Username" dan "Password" tampil, dan bagian "Biodata" tidak tampil

### Requirement: Register tanpa email
Sistem SHALL membuat akun hanya dengan username dan password. Form "Buat akun" MUST NOT meminta email. Akun yang dibuat MUST langsung bisa dipakai tanpa konfirmasi email, dan semua data sesi anonim MUST tetap milik akun itu.

#### Scenario: Buat akun saat Confirm email menyala
- **WHEN** setelan Confirm email di Supabase menyala dan pengguna anonim dengan 2 pekerjaan membuat akun "andi_servis" dengan password "rahasia123"
- **THEN** halaman profil "@andi_servis" tampil, 2 pekerjaan tetap tampil, dan tidak ada email yang dikirim

### Requirement: Biodata opsional
Sistem SHALL menyimpan biodata opsional: "Nama lengkap" (maks. 80 karakter), "Nama usaha/bengkel" (maks. 80 karakter), "No. HP/WhatsApp" (8–15 digit setelah spasi, tanda hubung, dan awalan + dibuang), dan "Alamat usaha" (maks. 200 karakter). Isian kosong MUST disimpan sebagai kosong. Input yang melanggar aturan MUST ditolak dengan pesan yang menyebut isiannya, tanpa mengubah data. Setelah tersimpan, sistem menampilkan "Biodata tersimpan."

#### Scenario: Simpan biodata sebagian
- **WHEN** pengguna mengisi Nama lengkap "Andi Saputra" dan No. HP "0812-3456-7890", membiarkan isian lain kosong, lalu menekan "Simpan biodata"
- **THEN** pesan "Biodata tersimpan." tampil, dan setelah halaman dimuat ulang Nama lengkap berisi "Andi Saputra" dan No. HP berisi "081234567890"

#### Scenario: No. HP tidak valid
- **WHEN** pengguna mengisi No. HP "12ab"
- **THEN** pesan "No. HP harus 8–15 digit." tampil dan biodata lama tidak berubah

### Requirement: Email opsional dengan verifikasi
Sistem SHALL membiarkan pengguna menambahkan atau mengganti email di bagian "Email". Setelah email valid dikirim, sistem MUST mengirim link konfirmasi ke email itu dan menampilkan "Cek email <alamat> untuk konfirmasi.". Email MUST NOT dipakai untuk login sebelum link diklik. Setelah link diklik, bagian "Email" menampilkan alamat itu dengan label "Terverifikasi". Bila belum pernah diisi, bagian ini menampilkan "Belum ada email".

#### Scenario: Tambah email
- **WHEN** pengguna mengisi email "andi@gmail.com" lalu menekan "Kirim link konfirmasi"
- **THEN** pesan "Cek email andi@gmail.com untuk konfirmasi." tampil dan bagian "Email" menampilkan "Menunggu konfirmasi: andi@gmail.com"

#### Scenario: Link konfirmasi diklik
- **WHEN** pengguna mengklik link konfirmasi untuk "andi@gmail.com"
- **THEN** ia diarahkan ke `/akun`, pesan "Email terverifikasi." tampil, dan bagian "Email" menampilkan "andi@gmail.com" dengan label "Terverifikasi"

#### Scenario: Link kedaluwarsa atau tidak valid
- **WHEN** pengguna membuka link konfirmasi yang sudah dipakai atau kedaluwarsa
- **THEN** ia diarahkan ke `/akun` dengan pesan "Link konfirmasi tidak valid atau sudah kedaluwarsa." dan email lama tidak berubah

### Requirement: Satu email untuk satu akun
Sistem MUST menolak email yang sudah terverifikasi di akun lain dengan pesan "Email sudah dipakai akun lain.", tanpa mengirim email.

#### Scenario: Email sudah dipakai
- **WHEN** akun "budi" sudah memverifikasi "andi@gmail.com" dan akun "andi_servis" mengisi email yang sama
- **THEN** pesan "Email sudah dipakai akun lain." tampil dan tidak ada email konfirmasi yang dikirim

### Requirement: Masuk dengan username atau email
Form "Masuk" SHALL berisi isian "Username atau email" dan "Password". Isian yang mengandung "@" MUST diperlakukan sebagai email terverifikasi; selain itu sebagai username. Untuk username yang tidak ada, email yang tidak ada atau belum terverifikasi, dan password yang salah, sistem MUST menampilkan pesan yang sama: "Username/email atau password salah.".

#### Scenario: Masuk dengan email terverifikasi
- **WHEN** pengguna di HP baru mengisi "andi@gmail.com" dan password yang benar untuk akun "andi_servis" yang emailnya terverifikasi
- **THEN** ia masuk sebagai "@andi_servis" dan melihat data miliknya

#### Scenario: Masuk dengan username setelah email ditambahkan
- **WHEN** akun "andi_servis" sudah memverifikasi "andi@gmail.com", lalu pengguna masuk dengan "andi_servis" dan password yang benar
- **THEN** ia masuk sebagai "@andi_servis"

#### Scenario: Email belum terverifikasi
- **WHEN** pengguna masuk dengan email yang masih menunggu konfirmasi
- **THEN** pesan "Username/email atau password salah." tampil dan sesi tidak berubah

### Requirement: Ganti username
Sistem SHALL membiarkan pengguna mengganti username dengan aturan yang sama seperti saat register. Username yang sudah dipakai akun lain MUST ditolak dengan "Username sudah dipakai.". Setelah berhasil, username lama MUST NOT bisa dipakai untuk masuk, dan username baru MUST bisa dipakai dengan password yang sama.

#### Scenario: Ganti username
- **WHEN** pengguna "andi_servis" mengganti username menjadi "andi.servis"
- **THEN** halaman profil menampilkan "@andi.servis", dan masuk dengan "andi_servis" ditolak sementara "andi.servis" diterima

### Requirement: Ganti password
Sistem SHALL meminta "Password lama" dan "Password baru" (8–72 karakter) untuk mengganti password. Password lama yang salah MUST ditolak dengan "Password lama salah." tanpa mengubah apa pun. Setelah berhasil, sistem menampilkan "Password diganti." dan pengguna tetap masuk.

#### Scenario: Password lama salah
- **WHEN** pengguna mengisi password lama yang salah
- **THEN** pesan "Password lama salah." tampil dan password tidak berubah

#### Scenario: Ganti password berhasil
- **WHEN** pengguna mengisi password lama yang benar dan password baru "rahasia456"
- **THEN** pesan "Password diganti." tampil, dan login berikutnya hanya berhasil dengan "rahasia456"

### Requirement: Foto profil
Sistem SHALL membiarkan pengguna memilih foto dari galeri atau kamera. Foto MUST dikompres di browser menjadi paling besar 512 px dan disimpan di bucket privat `avatar` pada folder milik pengguna, menggantikan foto lama. Foto hanya MUST bisa dibaca oleh pemiliknya. Pengguna bisa menekan "Hapus foto" untuk kembali ke inisial.

#### Scenario: Unggah foto
- **WHEN** pengguna memilih foto 3 MB dari galeri
- **THEN** foto baru tampil di halaman profil, dan file yang tersimpan berukuran paling besar 512 px

#### Scenario: Hapus foto
- **WHEN** pengguna menekan "Hapus foto"
- **THEN** inisial nama tampil menggantikan foto dan file foto dihapus dari Storage

### Requirement: Profil hanya milik pemiliknya
Sistem MUST menyimpan profil di tabel `profiles` dengan Row Level Security sehingga pengguna hanya bisa membaca dan mengubah profilnya sendiri. Username MUST unik di seluruh akun. Pengguna anonim MUST NOT punya baris profil.

#### Scenario: Akses profil pengguna lain
- **WHEN** pengguna "budi" meminta baris `profiles` milik "andi_servis" lewat API Supabase
- **THEN** tidak ada baris yang dikembalikan

### Requirement: Profil tidak tersedia tanpa Supabase
Sistem MUST NOT menampilkan halaman profil saat aplikasi berjalan dengan penyimpanan lokal tanpa Supabase. Halaman `/akun` di mode itu tetap menampilkan "Akun belum tersedia di mode penyimpanan lokal.".

#### Scenario: Mode penyimpanan lokal
- **WHEN** aplikasi berjalan tanpa env Supabase dan pengguna membuka `/akun`
- **THEN** pesan "Akun belum tersedia di mode penyimpanan lokal." tampil tanpa form
