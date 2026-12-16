# Spec Delta

## ADDED Requirements

### Requirement: Kartu utang ke toko
Sistem SHALL menampilkan kartu "Utang ke toko" di beranda berisi total pengeluaran tempo yang belum dilunasi, hanya bila totalnya lebih dari Rp0.

#### Scenario: Ada utang
- **WHEN** ada pengeluaran tempo belum lunas Rp450.000 di "Toko Sinar" dan Rp100.000 di "Toko Jaya"
- **THEN** Beranda menampilkan "Utang ke toko Rp550.000"

#### Scenario: Tidak ada utang
- **WHEN** semua pengeluaran tempo sudah dilunasi
- **THEN** kartu "Utang ke toko" tidak ditampilkan

### Requirement: Peringatan utang lama
Sistem SHALL menampilkan satu peringatan per toko bila ada pengeluaran tempo belum lunas di toko itu yang tanggalnya ≥ 14 hari lalu. Nominal peringatan adalah total utang belum lunas ke toko itu, dan jumlah hari dihitung dari transaksi tempo tertua.

#### Scenario: Utang 14 hari
- **WHEN** ada pengeluaran tempo belum lunas di "Toko Sinar" Rp300.000 tanggal 14 hari lalu dan Rp150.000 tanggal 3 hari lalu
- **THEN** Beranda menampilkan "Utang ke Toko Sinar Rp450.000, sudah 14 hari belum dibayar."

#### Scenario: Utang baru belum diperingatkan
- **WHEN** satu-satunya utang ke "Toko Jaya" bertanggal 5 hari lalu
- **THEN** Beranda tidak menampilkan peringatan utang untuk "Toko Jaya"
