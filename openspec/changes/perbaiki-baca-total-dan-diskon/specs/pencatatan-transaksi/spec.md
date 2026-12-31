# Spec Delta

## MODIFIED Requirements

### Requirement: Validasi total struk
Sistem SHALL membandingkan total struk dengan jumlah subtotal item, dikurangi potongan harga dan ditambah biaya tambahan yang tertulis di struk. Jika berbeda lebih dari Rp1, transaksi MUST berstatus "Perlu Dicek" dan MUST NOT tersimpan otomatis.

#### Scenario: Total tidak cocok
- **WHEN** struk berisi item Rp65.000 dan Rp20.000 dengan total tertulis Rp90.000, tanpa potongan atau biaya tambahan
- **THEN** transaksi tersimpan berstatus "Perlu Dicek"

#### Scenario: Struk berdiskon cocok
- **WHEN** struk berisi item Rp65.000 dan Rp20.000, diskon Rp5.000, dan total Rp80.000
- **THEN** transaksi bernilai Rp80.000 dan tidak berstatus "Perlu Dicek"

#### Scenario: Struk dengan ongkir cocok
- **WHEN** struk berisi item Rp42.500 dan Rp55.500, ongkir Rp15.000, dan total Rp113.000
- **THEN** transaksi bernilai Rp113.000, tidak berstatus "Perlu Dicek", dan ongkir tidak muncul sebagai barang

#### Scenario: Diskon sudah termasuk di harga barang
- **WHEN** subtotal barang yang tercetak sudah dipotong diskon dan jumlahnya sama dengan total
- **THEN** diskon tidak dikurangkan lagi dan transaksi tidak berstatus "Perlu Dicek"

#### Scenario: Potongan tidak menjelaskan selisih
- **WHEN** struk berisi item Rp85.000, diskon Rp5.000, dan total terbaca Rp90.000
- **THEN** transaksi berstatus "Perlu Dicek" dan asisten bertanya sebelum menyimpan

#### Scenario: Struk berdiskon tersimpan otomatis
- **GIVEN** toko sudah dikenal dan tepat satu pekerjaan cocok
- **WHEN** struk berdiskon yang hitungannya cocok dan bernilai di bawah Rp1.000.000 terbaca jelas
- **THEN** transaksi tersimpan otomatis tanpa pertanyaan

## ADDED Requirements

### Requirement: Total dibedakan dari uang pembayaran
Sistem MUST mencatat jumlah yang harus dibayar sebagai total transaksi, bukan subtotal sebelum potongan, uang yang diserahkan, atau uang kembalian.

#### Scenario: Struk memuat uang tunai dan kembalian
- **WHEN** struk memuat SUBTOTAL Rp98.000, ONGKIR Rp15.000, TOTAL Rp113.000, TUNAI Rp150.000, dan KEMBALI Rp37.000
- **THEN** total transaksi adalah Rp113.000

#### Scenario: Uang tunai tetap terbaca sebagai total
- **WHEN** hasil bacaan struk yang sama berisi total Rp150.000
- **THEN** transaksi berstatus "Perlu Dicek" dan asisten bertanya sebelum menyimpan

### Requirement: Rincian potongan dan biaya terlihat
Sistem SHALL menampilkan potongan harga dan biaya tambahan yang terbaca pada langkah membaca struk di "Langkah Asisten". Rincian bernilai nol MUST NOT ditampilkan.

#### Scenario: Struk berdiskon
- **WHEN** pengguna membuka detail transaksi dari struk 2 barang dengan diskon Rp5.000 dan total Rp80.000
- **THEN** tampil langkah "Membaca struk (2 barang, potongan Rp5.000, total Rp80.000)"

#### Scenario: Struk dengan ongkir
- **WHEN** pengguna membuka detail transaksi dari struk 2 barang dengan ongkir Rp15.000 dan total Rp113.000
- **THEN** tampil langkah "Membaca struk (2 barang, biaya tambahan Rp15.000, total Rp113.000)"

#### Scenario: Struk tanpa potongan dan biaya
- **WHEN** pengguna membuka detail transaksi dari struk 2 barang tanpa potongan dan biaya tambahan
- **THEN** tampil langkah "Membaca struk (2 barang, total Rp85.000)"
