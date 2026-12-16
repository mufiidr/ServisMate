# Proposal

## Why

Banyak teknisi mengambil sparepart dulu di toko langganan dan membayarnya belakangan (tempo/bon). ServisMate sudah mengingatkan **piutang** (uang pelanggan yang belum masuk), tetapi tidak punya sisi sebaliknya: **utang ke toko**. Akibatnya teknisi bisa merasa uangnya cukup, padahal ada tagihan toko yang menunggu, dan hubungan dengan toko langganan bisa rusak karena lupa membayar.

## What Changes

- **Pengeluaran tempo:** Catat Cepat dan edit transaksi punya pilihan "Belum dibayar (tempo)" untuk pengeluaran.
- **Lunasi utang:** transaksi tempo di Riwayat punya tombol "Tandai Sudah Dibayar" yang mencatat tanggal pelunasan.
- **Kartu "Utang ke toko":** beranda menampilkan total utang yang belum dilunasi bila lebih dari Rp0.
- **Peringatan utang lama:** beranda memperingatkan utang ke satu toko yang sudah ≥ 14 hari.
- **Filter Riwayat "Utang Toko":** menampilkan pengeluaran tempo yang belum dilunasi.
- Untung per pekerjaan tidak berubah: pengeluaran tempo tetap dihitung sebagai modal pekerjaan sejak dicatat.

KF yang dicakup: perluasan KF-03 Catat Cepat, KF-13 Riwayat, dan peringatan proaktif beranda. Utang ke toko belum punya kode KF di proposal teknis V4.

Prioritas: **Nilai plus**. Usulan nomor urut di `docs/roadmap.md`: 11c.

### Out of scope

- Pelunasan sebagian (cicil utang ke toko). Satu transaksi tempo dilunasi sekaligus.
- Agen yang mengenali struk bertanda "TEMPO"/"BON" atau bertanya "Sudah dibayar atau tempo?". Agen tetap menyimpan pengeluaran sebagai sudah dibayar, dan teknisi menandai tempo lewat edit.
- Jatuh tempo yang diisi manual. Batas peringatan memakai 14 hari sejak tanggal transaksi.
- Pengingat ke toko atau ekspor daftar utang.

### Aturan otonomi

Agen tidak berubah. Transaksi yang disimpan agen selalu berstatus sudah dibayar. Menandai tempo dan melunasinya adalah tindakan teknisi.

## Capabilities

### New Capabilities

- `utang-toko`: penandaan pengeluaran tempo, pelunasan, dan daftar utang ke toko.

### Modified Capabilities

- `beranda-peringatan`: kartu "Utang ke toko" dan peringatan utang lama (ADDED requirement, requirement lama tidak berubah).
- `pencatatan-transaksi`: filter Riwayat "Utang Toko" (ADDED requirement).

> Prasyarat: `beranda-peringatan` dan `pencatatan-transaksi` masih berupa delta di change `bangun-mvp-servismate`. Delta change ini hanya ADDED, sehingga bisa di-archive kapan saja, tetapi sebaiknya setelah change tersebut.

## Impact

- **Database:** migrasi baru: kolom `transactions.tempo boolean not null default false` dan `transactions.tempo_lunas date`, ditambah check agar hanya pengeluaran yang boleh tempo.
- **Domain:** fungsi baru `utangToko` dan peringatan utang di `lib/domain/pekerjaan.ts` (atau berkas domain baru `lib/domain/utang.ts`), beserta test.
- **Server actions:** `app/actions.ts` (simpan/edit transaksi menerima `tempo`, aksi baru `lunasiUtang`).
- **UI:** `components/panel-catat.tsx`, `components/aksi-transaksi.tsx`, `app/riwayat/page.tsx`, `app/page.tsx`.
- **Data contoh:** `lib/contoh.ts`, `lib/supabase/mock.ts`.
- **Koordinasi:** bila `tambah-pembayaran-bertahap` sudah diterapkan, ringkasan per metode di Riwayat tidak menghitung pengeluaran tempo yang belum dilunasi.
- **Dependensi baru:** tidak ada.
