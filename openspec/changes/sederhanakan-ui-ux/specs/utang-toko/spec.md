# Spec Delta

## MODIFIED Requirements

### Requirement: Tandai pengeluaran tempo
Sistem SHALL menyediakan pilihan "Utang ke toko" pada Catat Cepat dan edit transaksi, hanya untuk transaksi Pengeluaran. Pengeluaran tempo MUST tetap dihitung sebagai pengeluaran pekerjaan terkait sejak dicatat.

#### Scenario: Catat sparepart tempo
- **WHEN** pengguna mencatat pengeluaran Rp450.000 di "Toko Sinar" kategori "Spare Part", mencentang "Utang ke toko", lalu menekan "Simpan"
- **THEN** Riwayat menampilkan transaksi itu dengan label "Utang"

#### Scenario: Pemasukan tidak bisa tempo
- **WHEN** pengguna memilih jenis Pemasukan di Catat Cepat
- **THEN** pilihan "Utang ke toko" tidak ditampilkan

#### Scenario: Untung pekerjaan tetap memotong modal tempo
- **WHEN** pekerjaan bertotal tagihan Rp300.000 punya pengeluaran tempo Rp120.000 yang belum dilunasi
- **THEN** detail pekerjaan menampilkan "Untung Rp180.000"

### Requirement: Lunasi utang toko
Sistem SHALL menyediakan tombol "Tandai Sudah Dibayar" pada pengeluaran tempo yang belum dilunasi. Setelah ditekan, sistem MUST menyimpan tanggal pelunasan hari ini dan transaksi tidak lagi terhitung sebagai utang.

#### Scenario: Melunasi utang
- **WHEN** pengguna membuka transaksi utang Rp450.000 di "Toko Sinar" lalu menekan "Tandai Sudah Dibayar"
- **THEN** label berubah menjadi "Utang · lunas 15 Des 2026" dan transaksi tidak muncul lagi di filter "Utang Toko"

#### Scenario: Tombol tidak tampil untuk transaksi biasa
- **WHEN** pengguna membuka pengeluaran yang tidak ditandai utang
- **THEN** tombol "Tandai Sudah Dibayar" tidak ditampilkan
