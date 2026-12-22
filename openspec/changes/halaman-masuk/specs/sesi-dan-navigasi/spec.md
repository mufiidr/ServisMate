# Spec Delta

## ADDED Requirements

### Requirement: Layar masuk untuk perangkat tanpa sesi
Sistem SHALL mengarahkan perangkat tanpa sesi yang membuka halaman mana pun ke `/masuk`, kecuali halaman offline dan tautan konfirmasi email. Layar ini MUST menampilkan nama "ServisMate", teks "Rekan AI pembukuan teknisi servis", tombol utama "Coba Tanpa Akun" dengan keterangan "Data hanya bisa dibuka di HP ini.", tombol "Masuk", dan tautan "Belum punya akun? Daftar". Menu, header, dan tombol chatbot MUST NOT tampil di layar ini. Membuka layar ini MUST NOT membuat akun tamu.

#### Scenario: Kunjungan pertama
- **WHEN** perangkat tanpa sesi membuka `/` atau `/pekerjaan`
- **THEN** layar `/masuk` tampil dengan "Coba Tanpa Akun", "Masuk", dan "Belum punya akun? Daftar", tanpa menu bawah dan tombol chatbot, dan tidak ada akun tamu yang dibuat

#### Scenario: Perangkat yang masih punya sesi
- **GIVEN** tamu dengan 3 pekerjaan yang sesinya dibuat sebelum change ini
- **WHEN** ia membuka `/pekerjaan`
- **THEN** 3 pekerjaannya tampil tanpa melewati layar masuk

#### Scenario: Membuka layar masuk saat sudah punya sesi
- **WHEN** tamu atau pengguna yang sudah masuk membuka `/masuk`
- **THEN** sistem mengarahkannya ke Beranda

#### Scenario: Permintaan data tanpa sesi
- **WHEN** permintaan tanpa sesi dikirim ke API aplikasi, misalnya chatbot
- **THEN** API menjawab status 401 dengan pesan "Sesi habis. Muat ulang halaman." dan tidak membuat akun tamu

#### Scenario: Tautan konfirmasi email gagal di browser tanpa sesi
- **WHEN** pengguna membuka tautan konfirmasi email yang tidak valid di browser tanpa sesi
- **THEN** layar masuk menampilkan "Link konfirmasi tidak valid atau sudah kedaluwarsa."

### Requirement: Sesi tamu atas pilihan pengguna
Sistem SHALL membuat sesi tamu hanya setelah pengguna menekan "Coba Tanpa Akun", lalu membuka Beranda. Menekan tombol itu dua kali MUST NOT membuat dua akun tamu. Bila gagal, sistem MUST menampilkan "Gagal memulai. Coba lagi." dan MUST NOT beralih diam-diam ke penyimpanan sementara.

#### Scenario: Coba tanpa akun
- **WHEN** pengguna menekan "Coba Tanpa Akun"
- **THEN** satu akun tamu dibuat dan Beranda kosong tampil

#### Scenario: Tombol ditekan dua kali
- **WHEN** pengguna menekan "Coba Tanpa Akun" dua kali dengan cepat
- **THEN** tombol nonaktif selama proses dan hanya satu akun tamu yang dibuat

#### Scenario: Layanan gagal
- **WHEN** pengguna menekan "Coba Tanpa Akun" saat layanan autentikasi gagal merespons
- **THEN** layar masuk tetap tampil dengan pesan "Gagal memulai. Coba lagi."

#### Scenario: Gangguan sementara pada pengguna yang punya sesi
- **WHEN** pengguna yang punya sesi membuka halaman saat layanan autentikasi tidak bisa dihubungi
- **THEN** sesinya tidak dihapus dan ia tidak diarahkan ke layar masuk

#### Scenario: Mencatat saat gangguan
- **WHEN** pengguna yang punya sesi menyimpan catatan saat layanan tidak bisa dihubungi
- **THEN** penyimpanan ditolak dengan pesan gagal, dan catatan MUST NOT disimpan sementara di memori server atau terlihat pengguna lain

### Requirement: Data hanya untuk pemiliknya
Sistem MUST membatasi semua data tamu dan pemilik akun pada pemiliknya lewat Row Level Security.

#### Scenario: Data pengguna lain tidak terlihat
- **WHEN** pengguna A meminta data pekerjaan
- **THEN** sistem hanya mengembalikan pekerjaan milik pengguna A

### Requirement: Layar masuk di penyimpanan lokal
Bila aplikasi berjalan tanpa env Supabase, layar masuk SHALL menampilkan "Coba Tanpa Akun" dan teks "Akun belum tersedia di mode penyimpanan lokal." tanpa pilihan "Masuk" dan "Daftar".

#### Scenario: Mode penyimpanan lokal
- **WHEN** perangkat tanpa sesi membuka aplikasi yang berjalan tanpa env Supabase lalu menekan "Coba Tanpa Akun"
- **THEN** Beranda tampil dan data tersimpan untuk sesi lokal itu

## REMOVED Requirements

### Requirement: Sesi anonim otomatis
**Reason**: Sesi tamu yang dibuat otomatis menumpuk akun kosong dan menyulitkan pengguna lama untuk masuk.
**Migration**: Diganti "Layar masuk untuk perangkat tanpa sesi", "Sesi tamu atas pilihan pengguna", dan "Data hanya untuk pemiliknya". Sesi tamu yang sudah ada tetap berlaku.
