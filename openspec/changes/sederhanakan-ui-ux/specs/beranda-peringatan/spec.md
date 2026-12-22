# Spec Delta

## MODIFIED Requirements

### Requirement: Kartu saldo keuntungan bersih
Kotak paling atas beranda SHALL menampilkan "Untung Servis Bulan Ini" sebagai angka terbesar, yaitu jumlah untung pekerjaan berstatus "Siap Diambil" atau "Lunas" yang tanggal selesainya di bulan berjalan. Kotak ini juga menampilkan "Uang Masuk" dan "Uang Keluar" final bulan berjalan. Nilai negatif MUST tampil dengan label "Rugi Servis Bulan Ini". Kotak ini MUST NOT menampilkan angka untung atau rugi lain.

#### Scenario: Saldo tampil
- **WHEN** bulan ini ada dua pekerjaan selesai dengan untung Rp300.000 dan Rp100.000, uang masuk Rp375.000, dan uang keluar usaha Rp205.000
- **THEN** kartu menampilkan "Untung Servis Bulan Ini" Rp400.000, "Uang Masuk" Rp375.000, dan "Uang Keluar" Rp205.000

#### Scenario: Rugi
- **WHEN** satu-satunya pekerjaan yang selesai bulan ini rugi Rp30.000
- **THEN** kartu menampilkan "Rugi Servis Bulan Ini" -Rp30.000

#### Scenario: Pekerjaan di luar hitungan
- **WHEN** ada pekerjaan yang selesai bulan lalu, pekerjaan yang masih dikerjakan, dan pekerjaan batal
- **THEN** ketiganya tidak dihitung dalam "Untung Servis Bulan Ini"

## ADDED Requirements

### Requirement: Daftar perlu ditindak
Beranda SHALL menampilkan semua peringatan dalam satu daftar "Perlu Ditindak", dengan urutan: lewat jadwal, belum dibayar pelanggan, belum diambil, utang ke toko, untung tipis, lalu tren biaya. Setiap pekerjaan MUST muncul paling banyak satu kali, memakai peringatan yang urutannya paling atas.

#### Scenario: Satu pekerjaan punya dua peringatan
- **WHEN** Servis Kipas Angin Pak Joko selesai 30 hari lalu, belum dibayar Rp60.000, dan belum diambil
- **THEN** daftar hanya memuat satu baris "Servis Kipas Angin Pak Joko selesai 30 hari lalu, belum dibayar Rp60.000."
- **AND** baris itu tetap menyediakan tombol "Ingatkan via WA" bila nomor HP pelanggan terisi

#### Scenario: Tidak ada yang perlu ditindak
- **WHEN** tidak ada peringatan
- **THEN** bagian "Perlu Ditindak" tidak tampil

### Requirement: Tiga tindakan pertama
Daftar "Perlu Ditindak" SHALL menampilkan maksimal 3 baris pertama. Bila lebih, sisanya MUST bisa dibuka lewat "Lihat semua (<jumlah>)" tanpa berpindah halaman.

#### Scenario: Lima peringatan
- **WHEN** ada 5 baris yang perlu ditindak
- **THEN** Beranda menampilkan 3 baris dan "Lihat semua (5)", dan menekannya menampilkan kelima baris

#### Scenario: Tiga peringatan atau kurang
- **WHEN** ada 3 baris yang perlu ditindak
- **THEN** ketiganya tampil tanpa "Lihat semua"

## REMOVED Requirements

### Requirement: Kartu ringkas beranda
**Reason**: Sudah digantikan kartu saldo dan grafik status pekerjaan.
**Migration**: Jumlah pekerjaan ada di "Status Pekerjaan"; total belum dibayar ada di halaman Pekerjaan.

### Requirement: Kartu belum dibayar pelanggan
**Reason**: Pekerjaan yang sama muncul lagi di daftar peringatan.
**Migration**: Pekerjaan yang perlu ditagih tampil di "Perlu Ditindak"; totalnya tampil di halaman Pekerjaan.

### Requirement: Kartu utang ke toko
**Reason**: Utang yang sama muncul lagi di daftar peringatan.
**Migration**: Utang lama tampil di "Perlu Ditindak"; total utang tampil di Riwayat dengan filter "Utang Toko".
