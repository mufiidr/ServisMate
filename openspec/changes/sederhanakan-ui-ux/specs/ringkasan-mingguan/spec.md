# Spec Delta

## MODIFIED Requirements

### Requirement: Beranda menampilkan ringkasan minggu lalu

Beranda SHALL menampilkan kartu berjudul "Ringkasan minggu lalu" dari baris `weekly_summaries` terbaru milik pengguna yang sedang membuka aplikasi. Kartu memuat:

- periode dalam format tanggal Indonesia;
- "Uang Masuk", "Uang Keluar", "Sisa Uang", dan "Belum Dibayar Pelanggan" dalam format rupiah.

Bila pengguna belum punya ringkasan, kartu MUST NOT ditampilkan. Pengguna MUST NOT melihat ringkasan milik pengguna lain.

#### Scenario: Ringkasan ada
- **WHEN** ringkasan terbaru pengguna berisi pendapatan 500000, pengeluaran 100000, untung 400000, dan piutang 85000 untuk periode 2026-12-14 s.d. 2026-12-20
- **THEN** Beranda menampilkan kartu "Ringkasan minggu lalu" dengan teks "14 Des 2026 s.d. 20 Des 2026", "Uang Masuk Rp500.000", "Uang Keluar Rp100.000", "Sisa Uang Rp400.000", dan "Belum Dibayar Pelanggan Rp85.000"

#### Scenario: Belum ada ringkasan
- **WHEN** pengguna belum punya baris di `weekly_summaries`
- **THEN** kartu "Ringkasan minggu lalu" tidak tampil dan bagian Beranda lain tetap tampil seperti biasa
