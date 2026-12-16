# Proposal

## Why

ServisMate sudah punya "Stok Sparepart Sisa" di halaman Atur, dan agen mengingatkan bila stok masih ada sebelum teknisi membeli lagi. Masalahnya, saat sparepart dari stok **dipakai** untuk sebuah pekerjaan, teknisi hanya bisa menekan tombol "−". Jumlah stok berkurang, tetapi harga belinya tidak dibebankan ke pekerjaan mana pun. Akibatnya untung per pekerjaan yang memakai stok terlihat lebih besar dari kenyataan, dan peringatan margin tipis tidak muncul. Ini bertentangan dengan nilai jual utama ServisMate (P5).

Fitur stok saat ini juga belum punya spec OpenSpec. Change ini sekaligus menjadi change pertama untuk capability stok.

## What Changes

- **Pakai stok untuk pekerjaan:** di detail pekerjaan ada tombol "Pakai dari Stok" untuk memilih sparepart dari stok dan jumlahnya. Stok berkurang dan modalnya (jumlah × harga beli) dicatat sebagai pemakaian stok pekerjaan itu.
- **Untung memperhitungkan modal stok:** untung pekerjaan = total tagihan − pengeluaran terkait − modal stok terpakai. Peringatan margin memakai angka yang sama.
- **Rincian di detail pekerjaan:** daftar "Sparepart dari stok" dengan nama, jumlah, dan modal.
- **Kembalikan ke stok:** pemakaian bisa dibatalkan dari detail pekerjaan, sehingga jumlah stok bertambah lagi dan modalnya dihapus dari pekerjaan.
- **Tidak menambah pengeluaran kas:** pemakaian stok tidak membuat transaksi baru, karena uangnya sudah keluar saat sparepart dibeli. Laporan kas tidak berubah.

KF yang dicakup: KF-20 Stok sparepart (roadmap #17 `tambah-stok-sparepart`). Change ini melengkapi bagian pemakaian stok, sementara pencatatan stok sisa dan pengingat agen sudah ada di kode.

Prioritas: **Bila sempat** (sesuai roadmap #17). Dampaknya ke akurasi untung per pekerjaan cukup besar, sehingga change ini layak dinaikkan bila waktu memungkinkan.

### Out of scope

- Menulis spec untuk perilaku stok yang sudah ada (tambah stok, ubah jumlah, `cek_stok` agen). Itu dicatat sebagai pekerjaan dokumentasi lanjutan.
- Agen yang otomatis memakai stok saat teknisi berkata "pakai kapasitor sisa buat kulkas Pak Budi".
- Harga rata-rata atau FIFO untuk stok dengan harga beli berbeda. Setiap baris stok punya harga belinya sendiri.
- Memindahkan modal dari pekerjaan asal saat sisa sparepart dijadikan stok (lihat Risks di design.md).

### Aturan otonomi

Agen tidak berubah. Pemakaian stok selalu dilakukan teknisi lewat tombol. `cek_stok` tetap hanya membaca.

## Capabilities

### New Capabilities

- `stok-sparepart`: pemakaian stok sparepart untuk pekerjaan beserta pengembaliannya.

### Modified Capabilities

- `pekerjaan-servis`: untung per pekerjaan memperhitungkan modal stok terpakai (ADDED requirement).

> Prasyarat: `pekerjaan-servis` masih berupa delta di `bangun-mvp-servismate` dan `perkuat-alur-servis-teknisi`. Delta change ini hanya ADDED.

## Impact

- **Database:** migrasi baru: tabel `stock_usages` (job, item stok, snapshot nama dan harga beli, jumlah) dengan RLS pemilik.
- **Domain:** `lib/domain/pekerjaan.ts` (`modalStokPekerjaan`, `untungPekerjaan` dan peringatan margin menerima pemakaian stok) beserta test.
- **Server actions:** `app/actions.ts` (`pakaiStok`, `kembalikanStok`).
- **Data:** `lib/data.ts` (ambil pemakaian stok per pekerjaan dan semua pekerjaan).
- **UI:** `app/pekerjaan/[id]/page.tsx`, komponen baru panel pakai stok, `app/pekerjaan/page.tsx`, `app/page.tsx` (margin).
- **Data contoh:** `lib/contoh.ts`, `lib/supabase/mock.ts`.
- **Dependensi baru:** tidak ada.
