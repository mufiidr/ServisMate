# Verifikasi pakai-stok-ke-pekerjaan

Tanggal: 15 Des 2026. Lingkungan: `npm run dev` lokal (mode Supabase mock), viewport 360×800, data dari "Isi Data Contoh". Branch ini ditumpuk di atas `feat/tambah-catat-prive`.

## Otomatis

- `npm test`: 85 test lolos.
  - "Untung Rp170.000" (tagihan Rp250.000, pengeluaran Rp50.000, stok Rp30.000). Tanpa parameter pemakaian, hasilnya tetap Rp200.000.
  - Peringatan margin "Servis HP Andi: sparepart Rp180.000, tagihan Rp200.000, untung hanya Rp20.000."
  - Validasi "Stok Kapasitor 2uF hanya tersisa 1" dan penolakan untuk pekerjaan Lunas.
  - Semua test untung dan margin lama tetap lolos.
- `npm run typecheck` dan `npm run lint`: bersih.
- `npx @fission-ai/openspec validate pakai-stok-ke-pekerjaan --strict`: lolos.

## Manual di viewport HP

| Scenario | Langkah | Hasil |
|---|---|---|
| Data contoh | Isi Data Contoh → Pekerjaan | TV Bu Rina "Untung Rp142.500" (Rp150.000 − elco Rp7.500), sama di daftar dan detail. Detail menampilkan "Elco 450V 100uF × 1 · Rp7.500" |
| Pilihan stok | Pakai dari Stok | "Elco 450V 100uF · sisa 2 · Rp7.500/pcs", "Timah solder 0.8mm · sisa 1 · Rp25.000/pcs" |
| Jumlah melebihi stok | Elco jumlah 3 | "Stok Elco 450V 100uF hanya tersisa 2" |
| Pakai / stok habis | Elco jumlah 2 | "Elco 450V 100uF × 2 · Rp15.000" tampil, untung Rp127.500, Elco hilang dari pilihan stok |
| Stok asal sudah terhapus | Kembalikan × 2, lalu × 1 | Untung kembali ke Rp150.000. Atur menampilkan satu baris "Elco 450V 100uF, Sisa 3 pcs · Rp7.500/pcs" |
| Riwayat tidak berubah | Riwayat | Tetap 11 transaksi, tidak ada transaksi Elco |
| Pekerjaan Lunas | Detail Servis AC Bu Sari | Bagian dan tombol "Pakai dari Stok" tidak tampil |

Console browser: tidak ada error dari aplikasi.

## Catatan implementasi

- Saat stok asal sudah terhapus, pengembalian menambah ke baris stok yang nama dan harga belinya sama, kalau ada. Baris baru hanya dibuat bila tidak ada yang cocok. Tanpa ini, mengembalikan dua pemakaian akan menghasilkan dua baris stok bernama sama. Bagi spec, hasilnya tetap sesuai: stok muncul lagi dengan jumlah dan harga yang benar.
- Ringkasan "Pengeluaran" di detail pekerjaan kini memuat modal stok, sehingga tagihan − pengeluaran = untung.
- Mock Supabase meniru `on delete set null` (stok → pemakaian), cascade (pekerjaan → pemakaian), dan `delete().select()`.

## Belum diverifikasi

- Migrasi `20261220000000_pemakaian_stok.sql` belum dijalankan ke Postgres, karena Docker atau Supabase lokal tidak tersedia. Akibatnya, penolakan `qty = 0` oleh constraint, RLS antarpengguna, dan `on delete set null` sungguhan belum diuji. Yang sudah teruji adalah perilaku setara di mock dan validasi Zod.
- Balapan dua pemakaian bersamaan (kunci optimistik "Stok berubah. Muat ulang halaman.") hanya diperiksa lewat kode.
- Scenario "Stok kosong" (tombol tersembunyi bila tidak ada stok) diperiksa lewat kode (`stok.length > 0`), tidak diuji di browser.
