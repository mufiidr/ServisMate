# Spec Delta

## Purpose

Agen AI yang memakai tools untuk membaca struk atau kalimat teknisi, mencocokkannya ke pekerjaan servis, dan memutuskan sendiri, bertanya, atau meminta konfirmasi sesuai aturan otonomi, sambil belajar dari jawaban teknisi.

## ADDED Requirements

### Requirement: Agen memakai tools
Sistem SHALL memproses foto struk atau kalimat teknisi lewat agen yang memanggil tools `baca_struk`, `cari_pekerjaan_aktif`, `cek_aturan`, `cek_duplikat`, `tanya_pengguna`, dan `simpan_transaksi`, dengan batas maksimal 8 langkah per permintaan.

#### Scenario: Foto struk diproses agen
- **WHEN** pengguna mengirim foto struk
- **THEN** agen membaca struk, mengecek pekerjaan aktif, aturan, dan duplikat sebelum menyimpan atau bertanya

### Requirement: Aturan otonomi ditegakkan server
Sistem MUST menentukan keputusan agen dari fakta, bukan hanya dari klaim model. Yakin berarti tepat satu pekerjaan kandidat, data terbaca jelas, dan ada aturan toko (untuk foto). Ragu berlaku untuk kondisi lain. Berisiko berarti struk ganda atau nominal ≥ Rp1.000.000.

#### Scenario: Yakin, simpan otomatis
- **GIVEN** aturan "Toko Jaya Elektronik → Sparepart" sudah ada dan hanya satu pekerjaan cocok
- **WHEN** struk Toko Jaya Elektronik Rp45.000 terbaca jelas
- **THEN** transaksi tersimpan otomatis dan pengguna melihat pesan bahwa agen sudah mencatatnya

#### Scenario: Ragu, toko baru
- **WHEN** struk dari toko yang belum pernah dicatat dikirim
- **THEN** agen tidak menyimpan final, melainkan menampilkan kartu pertanyaan berisi tebakan pekerjaan dan alasannya

#### Scenario: Berisiko, nominal besar
- **WHEN** struk bernilai Rp1.250.000 dikirim
- **THEN** agen meminta konfirmasi sebelum transaksi dianggap tersimpan

#### Scenario: Model mencoba menyimpan saat ragu
- **WHEN** model memanggil `simpan_transaksi` padahal ada dua pekerjaan kandidat
- **THEN** sistem mengubahnya menjadi kartu pertanyaan

### Requirement: Kartu pertanyaan agen
Sistem SHALL menampilkan pertanyaan agen yang belum dijawab di Beranda dan setelah proses catat, berisi pertanyaan, alasan, serta pilihan jawaban berupa pekerjaan kandidat, "Pekerjaan lain", dan "Stok sparepart (tanpa pekerjaan)".

#### Scenario: Menjawab pertanyaan
- **WHEN** pengguna memilih "Servis TV Bu Rina" pada kartu pertanyaan
- **THEN** transaksi dikaitkan ke pekerjaan itu, kartu hilang, dan status transaksi menjadi tersimpan

### Requirement: Agen belajar dari jawaban
Sistem SHALL menyimpan jawaban pengguna sebagai aturan toko → kategori, lalu menampilkan "Oke, lain kali <toko> otomatis masuk <kategori>." Aturan ini MUST dipakai `cek_aturan` pada struk berikutnya.

#### Scenario: Struk kedua dari toko yang sama
- **GIVEN** pengguna pernah menjawab pertanyaan untuk struk Toko Jaya Elektronik
- **WHEN** struk kedua dari Toko Jaya Elektronik dikirim dan hanya satu pekerjaan cocok
- **THEN** agen menyimpan otomatis tanpa bertanya

### Requirement: Deteksi struk ganda
Sistem SHALL mendeteksi struk dengan tempat, tanggal, dan total yang sama dengan transaksi yang sudah ada, lalu bertanya "Struk ini mirip dengan yang sudah dicatat (<nominal>, <toko>). Tetap simpan?" dengan pilihan "Tetap simpan" dan "Batalkan".

#### Scenario: Batalkan duplikat
- **WHEN** pengguna memilih "Batalkan" pada pertanyaan duplikat
- **THEN** transaksi duplikat dihapus dan tidak muncul di Riwayat

### Requirement: Jejak kerja agen
Sistem SHALL menyimpan setiap langkah agen per transaksi dan menampilkannya berurutan dengan tanda ✓ untuk langkah selesai dan ? untuk langkah yang menunggu pengguna.

#### Scenario: Lihat jejak
- **WHEN** pengguna membuka detail transaksi hasil agen
- **THEN** tampil daftar langkah seperti "✓ Membaca struk (2 barang, total Rp85.000)" dan "? Menunggu konfirmasi Anda"

### Requirement: Catat lewat chat atau suara
Sistem SHALL menerima kalimat bebas Bahasa Indonesia, diketik atau didiktekan lewat pengenal suara browser, dan memprosesnya dengan agen yang sama tanpa `baca_struk`.

#### Scenario: Kalimat menyebut pekerjaan
- **GIVEN** ada satu pekerjaan aktif "Kulkas" milik pelanggan "Pak Budi"
- **WHEN** pengguna mengirim "Tadi beli kapasitor 15 ribu buat kulkas Pak Budi"
- **THEN** pengeluaran Rp15.000 kategori Sparepart tersimpan dan dikaitkan ke pekerjaan kulkas Pak Budi

#### Scenario: Peramban tanpa pengenal suara
- **WHEN** peramban tidak mendukung pengenal suara
- **THEN** tombol mikrofon disembunyikan dan input teks tetap bisa dipakai

### Requirement: Kunci API hanya di server
Sistem MUST memanggil layanan AI hanya dari server. Jika kunci API belum diatur, sistem MUST menampilkan "Agen AI belum diaktifkan. Isi GEMINI_API_KEY di .env.local." tanpa crash.

#### Scenario: Kunci kosong
- **WHEN** GEMINI_API_KEY tidak diatur dan pengguna mengirim foto
- **THEN** pesan "Agen AI belum diaktifkan. Isi GEMINI_API_KEY di .env.local." tampil dan Catat Cepat tetap bisa dipakai
