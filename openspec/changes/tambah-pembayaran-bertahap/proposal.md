# Proposal

## Why

Saat ini pembayaran pelanggan hanya bisa dicatat sekaligus: ketika pekerjaan ditandai "Lunas", sistem mencatat satu pemasukan sebesar total tagihan. Padahal teknisi sering meminta **DP** untuk membeli sparepart, lalu pelanggan melunasi belakangan atau mencicil. Akibatnya:

1. Angka "Belum dibayar" di beranda, peringatan piutang, ringkasan mingguan, dan laporan terlihat lebih besar dari kenyataan, karena DP tidak dikurangkan.
2. DP yang dicatat lewat Catat Cepat ikut terhitung lagi saat pekerjaan ditandai Lunas, sehingga pemasukan **tercatat dua kali**.
3. Nota WhatsApp tidak bisa menampilkan "DP Rp100.000, sisa Rp170.000".
4. Teknisi tidak tahu berapa uang yang masuk tunai dan berapa lewat transfer/QRIS, sehingga uang di laci tidak bisa dicocokkan dengan uang di rekening.

Perubahan ini membuat angka piutang akurat, yaitu angka yang paling sering dilihat teknisi di beranda (P5).

## What Changes

- **Catat pembayaran per pekerjaan:** di detail pekerjaan ada tombol "Catat Pembayaran" untuk DP atau cicilan dengan nominal dan metode bayar. Tiap pembayaran tersimpan sebagai pemasukan "Ongkos Servis" yang dikaitkan ke pekerjaan itu.
- **Sisa tagihan:** sisa = total tagihan − pembayaran yang sudah tercatat. Detail pekerjaan menampilkan "Sudah dibayar" dan "Sisa tagihan". Pembayaran tidak boleh melebihi sisa.
- **Lunas otomatis:** jika pembayaran membuat sisa menjadi Rp0 dan status pekerjaan "Siap Diambil", status langsung menjadi "Lunas".
- **"Tandai Lunas" hanya mencatat sisa:** pemasukan yang dicatat saat Lunas adalah sisa tagihan, bukan total tagihan. Jika sisa Rp0, tidak ada pemasukan baru. **BREAKING (perilaku)** terhadap requirement "Status pekerjaan".
- **Tagihan tidak boleh lebih kecil dari yang sudah dibayar:** saat tarif atau harga sparepart diubah, sistem menolak jika total tagihan baru di bawah jumlah pembayaran.
- **Batal setelah DP:** ongkos cek dipotong dari DP. Pemasukan baru hanya untuk kekurangannya. Jika DP lebih besar dari ongkos cek, sistem menampilkan jumlah yang harus dikembalikan dan mencatatnya sebagai pengeluaran "Pengembalian ke Pelanggan".
- **Piutang memakai sisa:** kartu "Belum dibayar", peringatan piutang, ringkasan mingguan, dan ekspor laporan memakai sisa tagihan.
- **Nota menampilkan DP dan sisa:** bila sudah ada pembayaran tetapi belum lunas, nota memuat baris "Sudah dibayar" dan "Sisa".
- **Metode bayar:** setiap transaksi (pemasukan dan pengeluaran) punya metode "Tunai", "Transfer", atau "QRIS", default "Tunai". Riwayat menampilkan ringkasan bulan ini per kelompok "Tunai" dan "Transfer/QRIS".

KF yang dicakup: perluasan KF pekerjaan servis dan untung per pekerjaan, KF-11 Nota tagihan (baris DP/sisa), dan KF-13 Riwayat (ringkasan per metode). DP dan pembayaran sebagian tercatat sebagai out of scope di change `perkuat-alur-servis-teknisi` dan belum punya kode KF tersendiri di proposal teknis V4.

Prioritas: **Nilai plus**. Usulan nomor urut di `docs/roadmap.md`: 11b, setelah `perkuat-alur-servis-teknisi`.

### Out of scope

- Saldo awal kas dan rekening, serta saldo berjalan. Change ini hanya menampilkan arus masuk-keluar per metode untuk bulan berjalan.
- Mengubah atau menghapus satu pembayaran dari detail pekerjaan. Koreksi tetap lewat edit/hapus transaksi di Riwayat.
- Agen yang mengenali DP dari ucapan ("Pak Budi DP 100 ribu"). Agen hanya mencatat pengeluaran di change ini.
- Pengingat tagihan otomatis ke pelanggan.
- Metode bayar selain tiga pilihan di atas (e-wallet dihitung sebagai QRIS/Transfer).

### Aturan otonomi

Agen tidak berubah. Transaksi yang disimpan agen mendapat metode default "Tunai" dan bisa diubah teknisi di Riwayat. Pembayaran pelanggan selalu dicatat oleh teknisi sendiri, bukan oleh agen.

## Capabilities

### New Capabilities

- `pembayaran-pekerjaan`: pencatatan DP/cicilan per pekerjaan, sisa tagihan, lunas otomatis, dan batas pembayaran terhadap tagihan.

### Modified Capabilities

- `pekerjaan-servis`: "Tandai Lunas" mencatat sisa tagihan, dan pembatalan memperhitungkan pembayaran yang sudah masuk.
- `beranda-peringatan`: kartu "Belum dibayar" dan peringatan piutang memakai sisa tagihan.
- `nota-pelanggan`: nota memuat "Sudah dibayar" dan "Sisa" bila ada pembayaran sebagian.
- `pencatatan-transaksi`: metode bayar pada setiap transaksi dan ringkasan per metode di Riwayat.

> Prasyarat: capability yang dimodifikasi masih berupa delta di change `bangun-mvp-servismate` dan `perkuat-alur-servis-teknisi`. Kedua change itu harus di-archive lebih dulu sebelum change ini di-archive.

## Impact

- **Database:** migrasi baru: kolom `transactions.metode` (`tunai | transfer | qris`, default `tunai`). Tidak ada tabel baru, karena pembayaran disimpan sebagai transaksi `masuk` yang dikaitkan ke pekerjaan.
- **Domain:** `lib/domain/pekerjaan.ts` (`sudahDibayar`, `sisaTagihan`, piutang berbasis sisa) dan `lib/domain/pesan-pelanggan.ts` (`teksNota`), beserta test-nya.
- **Server actions:** `app/actions.ts` (`catatPembayaran` baru, `majukanStatus`, `batalkanPekerjaan`, `ubahPekerjaan`, simpan transaksi manual dengan metode).
- **UI:** `app/pekerjaan/[id]/page.tsx`, komponen baru panel pembayaran, `components/panel-nota-wa.tsx`, `components/panel-catat.tsx`, `components/aksi-transaksi.tsx`, `app/riwayat/page.tsx`, `app/page.tsx`.
- **Pemakai piutang lain:** `app/api/cron/mingguan/route.ts`, `components/panel-ekspor-laporan.tsx`, `app/api/analisis/route.ts`.
- **Data contoh:** `lib/contoh.ts`, `lib/supabase/mock.ts`.
- **Dependensi baru:** tidak ada.
