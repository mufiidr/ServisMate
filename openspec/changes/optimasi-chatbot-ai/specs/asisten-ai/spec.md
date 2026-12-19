# Spec Delta

## Purpose

Asisten AI menjawab pertanyaan teknisi tentang kondisi usahanya (kas, untung, piutang, stok, peringatan) dalam Bahasa Indonesia. Jawabannya cepat dan memakai angka yang sama dengan Beranda.

## ADDED Requirements

### Requirement: Angka jawaban berasal dari perhitungan server
Asisten AI SHALL memakai angka yang dihitung server dengan rumus yang sama dengan Beranda dan ekspor laporan. Angka tersebut meliputi pemasukan, pengeluaran usaha, keuntungan bersih, diambil pribadi, utang ke toko, piutang, dan untung per pekerjaan. AI MUST NOT diminta menjumlahkan data mentah sendiri.

#### Scenario: Keuntungan bersih sama dengan Beranda
- **GIVEN** Beranda menampilkan Keuntungan Bersih Rp330.000
- **WHEN** teknisi bertanya "Berapa keuntungan bersih saya?"
- **THEN** jawaban Asisten AI menyebut Rp330.000

#### Scenario: Transaksi menunggu konfirmasi tidak dihitung
- **GIVEN** ada pengeluaran Rp85.000 yang masih menunggu konfirmasi teknisi
- **WHEN** ringkasan usaha untuk Asisten AI dihitung
- **THEN** Rp85.000 itu tidak masuk ke total pengeluaran usaha

### Requirement: Ekspor laporan memakai ringkasan usaha yang sama
Angka pemasukan, pengeluaran usaha, laba bersih, diambil pribadi, dan piutang di ekspor laporan bulanan SHALL dihitung dengan ringkasan usaha yang sama dengan Asisten AI, dibatasi pada bulan berjalan. Transaksi yang menunggu konfirmasi MUST NOT dihitung.

#### Scenario: Pemasukan draf tidak masuk laporan
- **GIVEN** bulan ini ada pemasukan final Rp375.000 dan pemasukan Rp50.000 yang masih menunggu konfirmasi
- **WHEN** teknisi membuka ekspor laporan bulan ini
- **THEN** pemasukan bulan ini tertulis Rp375.000

### Requirement: Konteks yang dikirim ke AI dibatasi
Setiap pesan SHALL mengirim ke AI ringkasan angka dari seluruh data, ditambah daftar rinci yang jumlahnya dibatasi, berapa pun banyaknya data pengguna. Daftar rinci itu adalah pekerjaan aktif, piutang terbesar, pekerjaan dengan margin terendah, belanja per kategori bulan ini, dan stok menipis. Data mentah seluruh pekerjaan dan transaksi MUST NOT dikirim.

#### Scenario: Data besar tetap diringkas
- **GIVEN** pengguna memiliki 500 pekerjaan dan 2.000 transaksi
- **WHEN** teknisi mengirim satu pesan ke Asisten AI
- **THEN** setiap daftar rinci yang dikirim ke AI berisi paling banyak 10 entri
- **AND** angka total di ringkasan tetap dihitung dari seluruh 500 pekerjaan dan 2.000 transaksi

#### Scenario: Pertanyaan tentang pekerjaan aktif
- **GIVEN** ada pekerjaan aktif "TV Pak Budi" yang menunggu spare part
- **WHEN** teknisi bertanya "Pekerjaan apa saja yang masih jalan?"
- **THEN** jawaban menyebut TV Pak Budi

### Requirement: Jawaban tampil bertahap
Asisten AI SHALL menampilkan teks jawaban secara bertahap di panel chat sejak potongan pertama tiba, tanpa menunggu jawaban selesai. Selama menunggu potongan pertama, panel MUST menampilkan indikator memuat.

#### Scenario: Teks muncul sebelum jawaban selesai
- **WHEN** teknisi mengirim "Analisis kondisi usaha saya"
- **THEN** potongan awal jawaban tampil di panel sebelum seluruh jawaban selesai dibuat
- **AND** setelah jawaban selesai, teks lengkap tetap tampil sebagai satu balasan asisten

### Requirement: Jawaban yang terputus tetap ditampilkan
Bila aliran jawaban terputus setelah sebagian teks tampil, panel SHALL mempertahankan teks yang sudah tampil dan menambahkan keterangan "Jawaban terputus. Kirim ulang pertanyaanmu."

#### Scenario: Koneksi putus di tengah jawaban
- **GIVEN** sebagian jawaban sudah tampil
- **WHEN** aliran jawaban terputus sebelum selesai
- **THEN** teks yang sudah tampil tetap ada
- **AND** panel menampilkan "Jawaban terputus. Kirim ulang pertanyaanmu."

### Requirement: Model cadangan dan batas waktu
Bila model AI utama sibuk, kuotanya habis, atau model tidak tersedia sebelum jawaban mulai dikirim, sistem SHALL mencoba model cadangan. Seluruh percobaan MUST selesai dalam 25 detik sejak pesan diterima. Bila waktu habis sebelum ada jawaban, panel menampilkan "Asisten AI sedang lambat merespons. Coba lagi sebentar lagi."

#### Scenario: Model utama sibuk
- **GIVEN** model utama membalas kuota habis
- **WHEN** teknisi mengirim pesan
- **THEN** jawaban dibuat oleh model cadangan tanpa pesan error

#### Scenario: Semua model lambat
- **GIVEN** tidak ada model yang mulai menjawab dalam 25 detik
- **WHEN** teknisi mengirim pesan
- **THEN** panel menampilkan "Asisten AI sedang lambat merespons. Coba lagi sebentar lagi."

### Requirement: Pesan error yang jelas
Bila Asisten AI gagal sebelum jawaban dimulai, panel SHALL menampilkan pesan yang menjelaskan penyebabnya, bukan kode HTTP.

#### Scenario: API key belum diisi
- **GIVEN** GEMINI_API_KEY belum diisi di server
- **WHEN** teknisi mengirim pesan
- **THEN** panel menampilkan "Fitur AI belum aktif. Isi GEMINI_API_KEY di pengaturan Secrets terlebih dahulu."

#### Scenario: Kuota semua model habis
- **GIVEN** semua model membalas kuota habis
- **WHEN** teknisi mengirim pesan
- **THEN** panel menampilkan "Kuota AI sedang penuh atau server sibuk. Coba beberapa saat lagi."

### Requirement: Asisten AI hanya membaca data pengguna sendiri
Asisten AI SHALL hanya memakai data milik pengguna yang sedang masuk. Asisten AI MUST NOT membuat, mengubah, atau menghapus data apa pun. Kunci API AI MUST hanya ada di server.

#### Scenario: Data pengguna lain tidak terbaca
- **GIVEN** dua pengguna dengan data pekerjaan berbeda
- **WHEN** pengguna A bertanya tentang pekerjaannya
- **THEN** jawaban hanya memuat pekerjaan milik pengguna A

#### Scenario: Pertanyaan tidak mengubah data
- **WHEN** teknisi menulis "Hapus transaksi kemarin"
- **THEN** tidak ada transaksi yang berubah
