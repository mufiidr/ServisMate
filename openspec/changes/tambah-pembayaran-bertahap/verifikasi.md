# Verifikasi tambah-pembayaran-bertahap

Tanggal: 15 Des 2026 · Lingkungan: `npm run dev` lokal (mode Supabase mock), viewport 375×812, data dari "Isi / Reset Data Contoh".

## Otomatis

- `npm test`: 4 file, 61 test lolos (termasuk `sudahDibayar`, `sisaTagihan`, `tolakPembayaran`, `rencanaBatal`, `tolakTagihanBaru`, `ringkasMetode`, piutang berbasis sisa, nota DP).
- `npm run typecheck` dan `npm run lint`: bersih.
- `npx @fission-ai/openspec validate tambah-pembayaran-bertahap --strict`: lolos.

## Manual di viewport HP

| Scenario | Langkah | Hasil |
|---|---|---|
| Sisa setelah DP | Buka Servis HP Andi (DP contoh Rp100.000 QRIS) | "Sudah dibayar Rp100.000", "Sisa tagihan Rp100.000", untung tetap Rp20.000 |
| Bayar lebih dari sisa | Catat Pembayaran Rp150.000 di HP Andi | Ditolak: "Pembayaran melebihi sisa tagihan Rp100.000" |
| Catat DP | Kulkas Pak Budi (Siap Diambil, Rp300.000): Rp100.000 Transfer | "Pembayaran Rp100.000 tercatat. Sisa tagihan Rp200.000." |
| Nota setelah DP | Nota WA Kulkas | Memuat "Sudah dibayar: Rp100.000", "Sisa: Rp200.000", "Status: Menunggu Pelunasan" |
| DP mengurangi belum dibayar / piutang | Beranda | "Belum dibayar Rp200.000" dan "Servis Kulkas Pak Budi selesai 5 hari lalu, belum dibayar Rp200.000." |
| Lunas otomatis | Kulkas: "Lunasi Rp200.000" QRIS | "Pekerjaan lunas.", sisa Rp0, panel pembayaran hilang, transaksi berlabel QRIS |
| Tandai lunas setelah DP | HP Andi: Lanjut Kerjakan → Siap Diambil → Tandai Lunas | Pemasukan baru hanya Rp100.000, total dibayar Rp200.000 |
| Batal setelah DP > ongkos cek | TV Bu Rina: DP Rp100.000, batal ongkos Rp50.000 | "Pekerjaan dibatalkan. Kembalikan Rp50.000 ke pelanggan.", Riwayat: pengeluaran Rp50.000 "Pengembalian ke Pelanggan", detail tanpa sisa negatif |
| Metode bayar Catat Cepat | Pengeluaran Rp10.000 Transfer | "Tersimpan.", Riwayat menampilkan "Sparepart · Catat Cepat · Transfer" |
| Ringkasan per metode | Riwayat | "Tunai" dan "Transfer/QRIS Rp400.000" (100rb + 200rb + 100rb) |

Console browser: tidak ada error.

Perbaikan yang ditemukan saat uji: sisa negatif di pekerjaan Batal disembunyikan, pesan pembayaran lama tidak lagi tampil setelah status berubah, dan keterangan ringkasan metode di Riwayat tidak lagi tertumpuk.

## Belum diverifikasi

- Migrasi `20261217000000_metode_bayar.sql` belum dijalankan ke Postgres (Docker/Supabase lokal tidak berjalan). Task 1.1 tetap terbuka.
- Penolakan tagihan di bawah yang sudah dibayar hanya diuji lewat unit test (`tolakTagihanBaru`), belum lewat form Edit.
