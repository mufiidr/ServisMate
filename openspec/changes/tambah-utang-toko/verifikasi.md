# Verifikasi tambah-utang-toko

Tanggal: 15 Des 2026 · Lingkungan: `npm run dev` lokal (mode Supabase mock), viewport 360×800, data dari "Isi Data Contoh". Branch ditumpuk di atas `feat/tambah-pembayaran-bertahap`.

## Otomatis

- `npm test`: 68 test lolos. Test baru: total utang Rp550.000, peringatan "Utang ke Toko Sinar Rp450.000, sudah 14 hari belum dibayar." (gabungan nama tanpa beda huruf besar/kecil), utang baru dan utang lunas tanpa peringatan, jenis `utang` di `hitungPeringatan`, "Untung Rp180.000" dengan modal tempo, checkbox tempo diabaikan untuk pemasukan, dan utang belum lunas tidak mengurangi uang per metode.
- `npm run typecheck` dan `npm run lint`: bersih.
- `npx @fission-ai/openspec validate tambah-utang-toko --strict`: lolos.

## Manual di viewport HP

| Scenario | Langkah | Hasil |
|---|---|---|
| Data contoh | Isi Data Contoh → Beranda | Kartu "Utang ke toko Rp300.000" dan "Utang ke Toko Elektronik Sinar Rp300.000, sudah 15 hari belum dibayar." |
| Catat sparepart tempo | Catat Cepat: Pengeluaran Rp120.000, Toko Sinar, Kulkas Pak Budi, centang "Belum dibayar (tempo)" | "Tersimpan.", label "Tempo" di detail pekerjaan |
| Tempo tidak untuk pemasukan | Pilih Pemasukan di Catat Cepat dan form Edit | Checkbox tempo hilang |
| Modal tempo memotong untung | Detail Kulkas | Untung Rp265.000 → Rp145.000 |
| Kartu utang | Beranda | "Utang ke toko Rp420.000" |
| Filter Utang Toko | Riwayat → Utang Toko | Hanya dua tempo belum lunas, 30 Nov di atas 15 Des |
| Lunasi (klik ganda) | Klik ganda "Tandai Sudah Dibayar" pada Toko Sinar | Tanpa galat, label "Tempo · lunas 15 Des 2026", keluar dari filter, tombol hilang |
| Edit tempo | Form Edit transaksi tempo | Checkbox tercentang sesuai data |
| Semua lunas | Lunasi utang terakhir | Riwayat "Tidak ada utang ke toko.", kartu dan peringatan utang hilang dari Beranda |
| Uang per metode | Riwayat | Tempo belum lunas Rp120.000 tidak mengurangi saldo Tunai |

Console browser: tidak ada error dari aplikasi. Satu-satunya error adalah koneksi WebSocket HMR yang gagal saat server dev dimulai ulang.

## Belum diverifikasi

- Migrasi `20261218000000_utang_toko.sql` belum dijalankan ke Postgres (Docker tidak berjalan), jadi constraint `transactions_tempo_keluar` dan `transactions_tempo_lunas` belum teruji. Task 1.1 tetap terbuka.
- Penolakan "Transaksi ini bukan utang." dan kunci `.is("tempo_lunas", null)` pada `lunasiUtang` hanya diperiksa lewat kode. Di UI, tombolnya tidak muncul untuk transaksi non-tempo, dan klik ganda sudah dicegah oleh tombol yang dinonaktifkan.
