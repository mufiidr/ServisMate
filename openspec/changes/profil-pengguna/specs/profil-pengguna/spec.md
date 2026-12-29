# Spec Delta

## Purpose

Memberi pengguna yang sudah punya akun halaman profil untuk melengkapi biodata, menambahkan email terverifikasi, masuk dengan username atau email, dan mengelola username, password, serta foto profil, sementara aplikasi tetap bisa dipakai tanpa login.

## ADDED Requirements

### Requirement: Halaman profil
Sistem SHALL menampilkan halaman profil di `/akun` bagi pengguna yang sudah masuk, berisi foto profil (atau inisial bila belum ada foto), nama lengkap (atau username bila nama kosong), "@<username>", kartu "Biodata" yang juga memuat email, kartu "Keamanan" (username dan password), dan tombol "Keluar". Pengguna anonim di `/akun` MUST tetap melihat form "Buat akun" dan "Masuk".

#### Scenario: Pengguna yang sudah masuk membuka Akun
- **WHEN** pengguna "andi_servis" yang sudah masuk membuka `/akun`
- **THEN** halaman menampilkan "@andi_servis", kartu "Biodata" berisi isian email, kartu "Keamanan", tombol "Simpan profil", tombol "Ubah Username dan Password", dan tombol "Keluar", tanpa form "Buat akun"

#### Scenario: Pengguna anonim membuka Akun
- **WHEN** pengguna anonim membuka `/akun`
- **THEN** form "Buat akun" dengan isian "Username" dan "Password" tampil, dan bagian "Biodata" tidak tampil

### Requirement: Dua tombol simpan di profil
Foto, biodata, dan email SHALL disimpan bersama lewat tombol "Simpan profil", yang berhasil menampilkan "Profil tersimpan.". Username dan password SHALL disimpan terpisah lewat tombol "Simpan" di kartu "Keamanan", yang berhasil menampilkan "Username dan password tersimpan.". Setiap tombol MUST memvalidasi semua isiannya sebelum ada yang disimpan dan MUST NOT mengubah isian milik tombol lain.

#### Scenario: Ubah foto, biodata, dan email sekaligus
- **WHEN** pengguna mengganti Nama lengkap menjadi "Andi Saputra" dan mengisi email "andi@gmail.com", lalu menekan "Simpan profil" sekali
- **THEN** pesan "Profil tersimpan. Cek emailmu untuk konfirmasi." tampil dan nama "Andi Saputra" tampil setelah dimuat ulang

#### Scenario: Simpan keamanan tidak mengubah biodata
- **WHEN** pengguna mengubah Nama lengkap tanpa menekan "Simpan profil", lalu menyimpan username baru di kartu "Keamanan"
- **THEN** username berubah dan Nama lengkap tetap yang lama setelah dimuat ulang

### Requirement: Isian keamanan tersembunyi sampai dibuka
Kartu "Keamanan" SHALL awalnya hanya menampilkan tombol "Ubah Username dan Password". Isian username, password sekarang, password baru, dan konfirmasi password, dalam urutan itu, MUST baru muncul setelah tombol itu ditekan, bersama tombol "Simpan" dan "Batal". Setelah tersimpan atau dibatalkan, isian MUST tertutup lagi.

#### Scenario: Buka dan batal ubah username dan password
- **WHEN** pengguna membuka `/akun`, menekan "Ubah Username dan Password", lalu menekan "Batal"
- **THEN** isian username dan password tidak tampil sebelum tombol ditekan, tampil setelah ditekan, dan tertutup lagi tanpa menyimpan apa pun setelah "Batal"

#### Scenario: Simpan profil tidak mengubah username
- **WHEN** pengguna membuka isian Keamanan, mengetik username baru, tetapi menekan "Simpan profil"
- **THEN** username tidak berubah

#### Scenario: Satu isian tidak valid
- **WHEN** pengguna mengganti Nama lengkap dan mengisi No. HP "12ab", lalu menekan "Simpan profil"
- **THEN** pesan "No. HP harus 8–15 digit." tampil dan tidak ada bagian profil yang berubah

### Requirement: Register tanpa email
Sistem SHALL membuat akun hanya dengan username dan password. Form "Buat akun" MUST NOT meminta email. Akun yang dibuat MUST langsung bisa dipakai tanpa konfirmasi email, dan semua data sesi anonim MUST tetap milik akun itu.

#### Scenario: Buat akun saat Confirm email menyala
- **WHEN** setelan Confirm email di Supabase menyala dan pengguna anonim dengan 2 pekerjaan membuat akun "andi_servis" dengan password "rahasia123"
- **THEN** halaman profil "@andi_servis" tampil, 2 pekerjaan tetap tampil, dan tidak ada email yang dikirim

### Requirement: Biodata opsional
Sistem SHALL menyimpan biodata opsional: "Nama lengkap" (maks. 80 karakter), "Nama usaha/bengkel" (maks. 80 karakter), "No. HP/WhatsApp" (8–15 digit setelah spasi, tanda hubung, dan awalan + dibuang), dan "Alamat usaha" (maks. 200 karakter). Isian kosong MUST disimpan sebagai kosong. Input yang melanggar aturan MUST ditolak dengan pesan yang menyebut isiannya, tanpa mengubah data.

#### Scenario: Simpan biodata sebagian
- **WHEN** pengguna mengisi Nama lengkap "Andi Saputra" dan No. HP "0812-3456-7890", membiarkan isian lain kosong, lalu menekan "Simpan profil"
- **THEN** pesan "Profil tersimpan." tampil, dan setelah halaman dimuat ulang Nama lengkap berisi "Andi Saputra" dan No. HP berisi "081234567890"

#### Scenario: No. HP tidak valid
- **WHEN** pengguna mengisi No. HP "12ab"
- **THEN** pesan "No. HP harus 8–15 digit." tampil dan biodata lama tidak berubah

### Requirement: Email opsional dengan verifikasi
Isian email SHALL opsional; kosong berarti email tidak diubah. Profil yang disimpan dengan email baru MUST mengirim link konfirmasi dan menampilkan "Profil tersimpan. Cek emailmu untuk konfirmasi.". Email MUST NOT dipakai login sebelum link diklik. Bagian "Email" menampilkan "Belum ada email", label "Menunggu konfirmasi" tanpa menampilkan alamat yang menunggu, atau alamat dengan label "Terverifikasi".

#### Scenario: Tambah email
- **WHEN** pengguna mengisi email "andi@gmail.com" lalu menekan "Simpan profil"
- **THEN** pesan "Profil tersimpan. Cek emailmu untuk konfirmasi." tampil, bagian "Email" menampilkan label "Menunggu konfirmasi", dan "andi@gmail.com" tidak tampil di halaman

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
- **WHEN** pengguna "andi_servis" mengganti username menjadi "andi.servis" lalu menekan "Simpan" di kartu "Keamanan"
- **THEN** pesan "Username dan password tersimpan." tampil, halaman profil menampilkan "@andi.servis", dan masuk dengan "andi_servis" ditolak sementara "andi.servis" diterima

### Requirement: Ganti password
Isian "Password baru" (8–72 karakter) SHALL bersifat opsional; kosong berarti password tidak diganti. Bila diisi, "Password sekarang" MUST diisi dan benar, dan "Konfirmasi password" MUST sama dengan password baru. Password sekarang yang salah MUST ditolak dengan "Password sekarang salah." dan konfirmasi yang berbeda dengan "Konfirmasi password tidak sama dengan password baru.", tanpa mengubah username maupun password. Setelah berhasil, pengguna tetap masuk.

#### Scenario: Konfirmasi password berbeda
- **WHEN** pengguna mengisi password baru "rahasia456" dan konfirmasi "rahasia457", lalu menekan "Simpan" di kartu "Keamanan"
- **THEN** pesan "Konfirmasi password tidak sama dengan password baru." tampil, dan username maupun password tidak berubah

#### Scenario: Password sekarang salah
- **WHEN** pengguna mengganti username, mengisi password baru beserta konfirmasinya, dan mengisi password sekarang yang salah, lalu menekan "Simpan" di kartu "Keamanan"
- **THEN** pesan "Password sekarang salah." tampil, dan username maupun password tidak berubah

#### Scenario: Ganti password berhasil
- **WHEN** pengguna mengisi password sekarang yang benar serta password baru dan konfirmasi "rahasia456", lalu menekan "Simpan" di kartu "Keamanan"
- **THEN** pesan "Username dan password tersimpan." tampil, dan login berikutnya hanya berhasil dengan "rahasia456"

### Requirement: Lihat password
Setiap isian password pada form masuk, daftar, dan "Keamanan" SHALL punya tombol ikon mata untuk menampilkan atau menyembunyikan isinya. Password MUST tersembunyi saat form dibuka, dan tiap isian diatur sendiri-sendiri.

#### Scenario: Menampilkan password
- **WHEN** pengguna menekan ikon mata pada isian password, lalu menekannya sekali lagi
- **THEN** isinya terbaca setelah tekanan pertama dan tersembunyi lagi setelah tekanan kedua, tanpa mengubah isian atau mengirim form

### Requirement: Foto profil
Sistem SHALL membiarkan pengguna memilih foto dari galeri atau kamera, mengatur potongannya, lalu menyimpannya saat "Simpan profil" ditekan, di bucket privat `avatar` pada folder milik pengguna, menggantikan foto lama. Foto hanya MUST bisa dibaca oleh pemiliknya. Pengguna bisa menekan "Hapus foto" untuk kembali ke inisial; penghapusan juga baru terjadi saat "Simpan profil" ditekan.

#### Scenario: Unggah foto
- **WHEN** pengguna memilih foto, menekan "Pakai foto", lalu "Simpan profil"
- **THEN** foto itu tampil sebagai foto profil dan tersimpan di folder miliknya

### Requirement: Atur potongan foto
Setelah memilih foto, sistem SHALL membuka jendela "Atur foto" berbentuk lingkaran untuk menggeser foto, memperbesar atau memperkecil dengan slider "Zoom" maupun cubit dua jari, lalu "Pakai foto" atau "Batal". Potongan MUST dibuat di browser sebagai gambar 512 × 512 px dan tampil sebagai pratinjau sebelum disimpan.

#### Scenario: Atur potongan foto
- **WHEN** pengguna memilih foto 3 MB dari galeri, menggeser dan memperbesar wajah ke tengah lingkaran, menekan "Pakai foto", lalu "Simpan profil"
- **THEN** potongan itu tampil sebagai foto profil, dan file yang tersimpan berukuran 512 × 512 px

#### Scenario: Batal mengatur foto
- **WHEN** pengguna memilih foto lalu menekan "Batal" di jendela "Atur foto"
- **THEN** foto lama tetap tampil dan tidak ada yang diunggah

#### Scenario: Hapus foto
- **WHEN** pengguna menekan "Hapus foto" lalu "Simpan profil"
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
