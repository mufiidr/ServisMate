# Spec Delta

## ADDED Requirements

### Requirement: Isian bertahan saat gagal disimpan
Semua form pencatatan dan pengaturan SHALL mempertahankan seluruh isian, termasuk foto yang dipilih, bila penyimpanan gagal atau ditolak.

#### Scenario: Pekerjaan baru gagal disimpan
- **WHEN** pengguna menyimpan pekerjaan dan server menolak atau gagal menyimpannya
- **THEN** pesan gagal tampil dan semua isian tetap ada, sehingga pengguna cukup menekan "Simpan Pekerjaan" lagi

### Requirement: Label form pekerjaan
Form pekerjaan baru dan form ubah pekerjaan SHALL memakai label "Nama Pelanggan", "Nomor Telepon", "Perangkat", "Kerusakan", "Tarif Jasa", "Harga Spare Part", dan "Jadwal Pengambilan". Teks UI MUST menulis "spare part", bukan "sparepart"; kategori pengeluaran yang tersimpan sebagai "Sparepart" MUST tampil sebagai "Spare Part".

#### Scenario: Label baru tampil
- **WHEN** pengguna membuka halaman Pekerjaan Baru
- **THEN** form menampilkan label "Nama Pelanggan", "Nomor Telepon", "Perangkat", "Kerusakan", "Tarif Jasa", "Harga Spare Part", dan "Jadwal Pengambilan"

#### Scenario: Kategori spare part
- **WHEN** riwayat menampilkan transaksi berkategori tersimpan "Sparepart"
- **THEN** kategorinya tampil sebagai "Spare Part"

### Requirement: Nomor telepon dengan kode negara
Isian Nomor Telepon SHALL punya pilihan kode negara dengan bendera; tahap ini hanya "🇮🇩 +62". Nomor MUST disimpan dalam format internasional (contoh "+6281234567890"), dan awalan 0 yang diketik pengguna MUST dibuang. Nomor lama yang tersimpan dengan awalan 0 MUST tampil di form ubah tanpa awalan 0 dengan kode +62.

#### Scenario: Ketik nomor dengan awalan 0
- **WHEN** pengguna memilih +62 dan mengetik "081234567890"
- **THEN** pekerjaan tersimpan dengan nomor "+6281234567890" dan tautan WhatsApp menuju 6281234567890

#### Scenario: Nomor kosong
- **WHEN** pengguna tidak mengisi Nomor Telepon
- **THEN** pekerjaan tersimpan tanpa nomor telepon

### Requirement: Pilihan perangkat
Isian Perangkat SHALL berupa daftar pilihan: HP, Tablet, Laptop, Komputer/PC, TV, Kulkas, Mesin Cuci, AC, Kipas Angin, Rice Cooker, Dispenser, Setrika, dan Lainnya. Memilih "Lainnya" MUST menampilkan isian teks "Tulis perangkat" yang wajib diisi. Pekerjaan lama yang perangkatnya tidak ada di daftar MUST terbuka di form ubah dengan pilihan "Lainnya" dan teksnya terisi.

#### Scenario: Pilih dari daftar
- **WHEN** pengguna memilih "TV" lalu menyimpan
- **THEN** pekerjaan tersimpan dengan perangkat "TV"

#### Scenario: Pilih Lainnya
- **WHEN** pengguna memilih "Lainnya" dan mengetik "Speaker Aktif"
- **THEN** pekerjaan tersimpan dengan perangkat "Speaker Aktif"

#### Scenario: Lainnya kosong
- **WHEN** pengguna memilih "Lainnya" tanpa mengetik perangkat lalu menyimpan
- **THEN** sistem menolak dan menampilkan "Perangkat wajib diisi"

### Requirement: Isian nominal rupiah
Isian Tarif Jasa dan Harga Spare Part SHALL menampilkan awalan "Rp" dan titik pemisah ribuan otomatis saat mengetik, tanpa akhiran desimal. Nilai yang dikirim ke server MUST berupa integer rupiah tanpa titik.

#### Scenario: Format otomatis
- **WHEN** pengguna mengetik 200000 di Tarif Jasa
- **THEN** isian tampil "Rp 200.000" dan pekerjaan tersimpan dengan tarif jasa 200000

#### Scenario: Isian dikosongkan
- **WHEN** pengguna menghapus seluruh angka di Harga Spare Part lalu menyimpan
- **THEN** harga spare part tersimpan 0

### Requirement: Jadwal pengambilan
Tanggal yang sebelumnya disebut "Janji selesai" SHALL disebut "Jadwal Pengambilan" di form, dan daftar serta detail pekerjaan MUST menampilkan "Jadwal ambil <tanggal>". Penolakan tanggal sebelum tanggal masuk MUST berbunyi "Jadwal pengambilan tidak boleh sebelum tanggal masuk".

#### Scenario: Lencana jadwal
- **WHEN** pekerjaan berstatus Dikerjakan punya jadwal pengambilan 18 Des 2026
- **THEN** daftar dan detail pekerjaan menampilkan "Jadwal ambil 18 Des 2026"

#### Scenario: Jadwal sebelum tanggal masuk
- **WHEN** pengguna mengisi jadwal pengambilan lebih awal dari tanggal masuk
- **THEN** sistem menolak dan menampilkan "Jadwal pengambilan tidak boleh sebelum tanggal masuk"
