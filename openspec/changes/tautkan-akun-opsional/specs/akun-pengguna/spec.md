# Spec Delta

## Purpose

Memberi teknisi cara opsional untuk mengamankan data sesi anonim ke akun username + password, supaya riwayat pekerjaan dan uang tidak hilang saat cookie terhapus dan bisa dibuka lagi di perangkat lain.

## ADDED Requirements

### Requirement: Sesi anonim tetap bawaan
Sistem SHALL tetap membuka aplikasi dengan sesi anonim. Pembuatan akun MUST bersifat opsional: ajakan apa pun MUST bisa ditutup dan tidak menghalangi fitur apa pun.

#### Scenario: Pengguna tidak membuat akun
- **WHEN** pengguna anonim menutup ajakan buat akun lalu memakai semua halaman
- **THEN** semua fitur berjalan seperti sebelumnya

### Requirement: Halaman Akun
Sistem SHALL menyediakan halaman `/akun` yang dibuka dari ikon akun berlabel "Akun" di header (HP) dan di menu samping (desktop). Bagi pengguna anonim, halaman ini berisi judul "Amankan data kamu", teks "Data kamu saat ini hanya tersimpan di HP ini. Buat akun supaya tidak hilang dan bisa dibuka di HP lain.", isian "Username" dan "Password", tombol "Buat akun", dan tautan "Sudah punya akun? Masuk". Halaman Atur MUST NOT lagi menampilkan form akun.

#### Scenario: Pengguna anonim membuka halaman Akun
- **WHEN** pengguna anonim mengetuk ikon "Akun" di header
- **THEN** halaman `/akun` tampil dengan isian "Username", "Password", dan tombol "Buat akun"

#### Scenario: Halaman Atur tanpa form akun
- **WHEN** pengguna membuka halaman Atur
- **THEN** tidak ada isian username atau password di halaman itu

### Requirement: Ajakan buat akun di Beranda
Sistem SHALL menampilkan, hanya bagi pengguna anonim, banner "Data kamu belum aman" dengan tautan "Buat akun" ke `/akun` di Beranda, dan popup berjudul "Amankan data kamu" dengan tombol "Buat akun sekarang" (ke `/akun`) dan "Nanti saja". Popup MUST muncul paling banyak sekali per sesi browser dan MUST NOT tampil bagi pengguna yang sudah punya akun.

#### Scenario: Popup muncul bagi pengguna anonim
- **WHEN** pengguna anonim membuka Beranda pertama kali dalam satu sesi browser
- **THEN** popup "Amankan data kamu" tampil dengan tombol "Buat akun sekarang" dan "Nanti saja"

#### Scenario: Nanti saja
- **WHEN** pengguna menekan "Nanti saja" lalu membuka Beranda lagi di sesi browser yang sama
- **THEN** popup tidak muncul lagi, tetapi banner "Data kamu belum aman" tetap tampil

#### Scenario: Pengguna sudah punya akun
- **WHEN** pengguna yang sudah masuk membuka Beranda
- **THEN** popup dan banner ajakan tidak tampil

### Requirement: Aturan username dan password
Sistem MUST menerima username 3–20 karakter yang hanya berisi huruf kecil, angka, titik, atau garis bawah, dan password minimal 8 karakter. Huruf besar pada username MUST diubah menjadi huruf kecil. Input yang tidak memenuhi aturan MUST ditolak dengan pesan yang menjelaskan aturannya, tanpa mengubah data.

#### Scenario: Username tidak valid
- **WHEN** pengguna mengisi username "an" atau "andi servis"
- **THEN** sistem menampilkan "Username 3–20 karakter: huruf kecil, angka, titik, atau garis bawah." dan akun tidak dibuat

#### Scenario: Password terlalu pendek
- **WHEN** pengguna mengisi password "1234567"
- **THEN** sistem menampilkan "Password minimal 8 karakter." dan akun tidak dibuat

#### Scenario: Huruf besar pada username
- **WHEN** pengguna membuat akun dengan username "Andi_Servis"
- **THEN** akun tersimpan dengan username "andi_servis"

### Requirement: Membuat akun mempertahankan data
Sistem SHALL mengubah pengguna anonim menjadi pengguna permanen saat ia membuat akun. Sistem MUST mempertahankan ID pengguna yang sama, sehingga semua pekerjaan, transaksi, aturan, dan stok tetap miliknya. Password MUST disimpan hanya dalam bentuk hash oleh layanan autentikasi.

#### Scenario: Buat akun berhasil
- **GIVEN** pengguna anonim punya 3 pekerjaan dan transaksi Rp85.000
- **WHEN** ia mengisi username "andi_servis" dan password yang valid lalu menekan "Buat akun"
- **THEN** halaman Akun menampilkan "Masuk sebagai andi_servis", dan 3 pekerjaan serta transaksi Rp85.000 tetap tampil

#### Scenario: Username sudah dipakai
- **GIVEN** username "andi_servis" sudah dimiliki pengguna lain
- **WHEN** pengguna anonim membuat akun dengan username "andi_servis"
- **THEN** sistem menampilkan "Username sudah dipakai." dan sesi anonimnya tetap aktif tanpa perubahan data

### Requirement: Masuk ke akun yang sudah ada
Sistem SHALL menyediakan form "Masuk" (username + password) bagi pengguna anonim untuk membuka data akun yang sudah ada. Sebelum masuk, sistem MUST menampilkan peringatan "Catatan yang dibuat di HP ini sebelum masuk tidak akan ikut pindah." di form tersebut, dengan tombol "Masuk" dan "Batal".

#### Scenario: Masuk di perangkat baru
- **GIVEN** akun "andi_servis" berisi 3 pekerjaan, dan perangkat baru punya sesi anonim kosong
- **WHEN** pengguna menekan "Sudah punya akun? Masuk", mengisi username dan password yang benar, lalu menekan "Masuk"
- **THEN** ia melihat 3 pekerjaan miliknya dan halaman Akun menampilkan "Masuk sebagai andi_servis"

#### Scenario: Data terbuka lagi setelah cookie hilang
- **GIVEN** pengguna sudah membuat akun "andi_servis"
- **WHEN** cookie perangkat dihapus lalu ia masuk dengan username dan password yang sama
- **THEN** semua data lamanya tampil kembali

#### Scenario: Username atau password salah
- **WHEN** pengguna masuk dengan password yang salah atau username yang tidak ada
- **THEN** sistem menampilkan "Username atau password salah." tanpa menyebut bagian mana yang salah, dan sesi anonimnya tetap aktif

#### Scenario: Batal masuk
- **WHEN** pengguna menekan "Batal" pada form masuk
- **THEN** halaman Akun kembali ke form "Buat akun" dan tidak ada yang berubah

### Requirement: Keluar dari akun
Sistem SHALL menampilkan tombol "Keluar" bagi pengguna yang sudah masuk. Sebelum keluar, sistem MUST meminta konfirmasi dengan teks "Setelah keluar, HP ini kembali kosong sampai kamu masuk lagi. Lanjutkan?" dan tombol "Ya, keluar" serta "Batal". Setelah keluar, perangkat MUST memakai sesi anonim baru.

#### Scenario: Keluar
- **GIVEN** pengguna masuk sebagai "andi_servis" dengan 3 pekerjaan
- **WHEN** ia menekan "Keluar" lalu "Ya, keluar"
- **THEN** halaman Akun menampilkan form "Amankan data kamu", daftar pekerjaan kosong, dan data akun "andi_servis" tetap utuh untuk dibuka lagi

#### Scenario: Batal keluar
- **WHEN** pengguna menekan "Keluar" lalu "Batal"
- **THEN** ia tetap masuk sebagai "andi_servis"

### Requirement: Gagal karena layanan
Sistem SHALL menampilkan "Gagal memproses akun. Coba lagi." bila layanan autentikasi gagal karena sebab selain input salah atau username terpakai, dan MUST mempertahankan sesi yang sedang aktif.

#### Scenario: Layanan autentikasi tidak bisa dihubungi
- **WHEN** pengguna menekan "Buat akun" saat layanan autentikasi gagal merespons
- **THEN** sistem menampilkan "Gagal memproses akun. Coba lagi." dan data tidak berubah

### Requirement: Akun tidak tersedia tanpa Supabase
Sistem MUST NOT menampilkan banner atau popup ajakan saat aplikasi berjalan dengan penyimpanan lokal tanpa Supabase, karena di mode itu tidak ada akun sungguhan. Halaman `/akun` di mode itu SHALL menampilkan "Akun belum tersedia di mode penyimpanan lokal." tanpa form.

#### Scenario: Mode penyimpanan lokal
- **WHEN** aplikasi berjalan tanpa env Supabase dan pengguna membuka Beranda lalu halaman Akun
- **THEN** Beranda tidak menampilkan banner atau popup, dan halaman Akun menampilkan "Akun belum tersedia di mode penyimpanan lokal."
