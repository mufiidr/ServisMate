# Design

## Context

- `transactions` menyimpan pengeluaran dan pemasukan dengan `tanggal`, `toko`, `total`, dan `job_id`. Tidak ada penanda sudah/belum dibayar.
- Riwayat (`app/riwayat/page.tsx`) sudah punya filter Semua / Perlu Dicek / Hari Ini / Bulan Ini lewat query string.
- Peringatan beranda dihitung oleh fungsi murni `hitungPeringatan` di `lib/domain/pekerjaan.ts`, dengan jenis `piutang | margin | tren`.
- `untungPekerjaan` menjumlahkan semua pengeluaran final yang dikaitkan ke pekerjaan.

## Goals / Non-Goals

**Goals:**
- Utang dihitung dari data transaksi yang sudah ada, tanpa tabel baru.
- Untung per pekerjaan tidak berubah. Modal tetap terpakai walaupun belum dibayar ke toko.

**Non-Goals:**
- Tidak ada perubahan agen.
- Tidak ada pencatatan arus kas terpisah saat utang dilunasi.

## Decisions

### 1. Dua kolom di `transactions`
Migrasi `20261218000000_utang_toko.sql`:
```sql
alter table public.transactions
  add column if not exists tempo boolean not null default false,
  add column if not exists tempo_lunas date;
alter table public.transactions
  add constraint transactions_tempo_keluar check (not tempo or tipe = 'keluar'),
  add constraint transactions_tempo_lunas check (tempo_lunas is null or tempo);
```
Utang aktif = `tempo and tempo_lunas is null`. RLS `transactions` yang ada tetap berlaku.
- **Alternatif ditolak:** tabel `utang`. Data utang hanya relevan untuk satu transaksi, sehingga tabel terpisah hanya menambah join.

### 2. Pelunasan tidak membuat transaksi baru
`lunasiUtang(id)` meng-update `tempo_lunas = hariIni()` dengan kunci `.eq('tempo', true).is('tempo_lunas', null)` agar klik ganda aman.
- **Alasan:** pengeluaran sudah tercatat sekali pada tanggal pembelian. Membuat transaksi baru saat pelunasan akan menghitung modal dua kali.
- **Konsekuensi:** laporan bulanan tetap berbasis tanggal pembelian. Ini sesuai cara teknisi memikirkan modal per pekerjaan.

### 3. Domain
Berkas baru `lib/domain/utang.ts`:
- `totalUtang(transaksi)`: jumlah utang aktif.
- `peringatanUtang(transaksi, hariIni)`: kelompokkan utang aktif per `toko` (null → "toko tanpa nama"), lalu buat peringatan bila transaksi tertua ≥ 14 hari.

`hitungPeringatan` memanggil `peringatanUtang` dan menambah jenis `utang` ke tipe `Peringatan`. `TransaksiRingkas` mendapat `tempo` dan `tempo_lunas` (opsional di tipe, agar pemanggil lama tetap kompilasi).

### 4. UI
- Catat Cepat: checkbox "Belum dibayar (tempo)" yang hanya dirender untuk Pengeluaran.
- Riwayat: chip filter `?filter=utang`, label "Tempo" atau "Tempo · lunas 15 Des 2026", tombol "Tandai Sudah Dibayar" di baris/aksi transaksi.
- Beranda: kartu "Utang ke toko" di bawah kartu ringkas, hanya bila > 0.

## Risks / Trade-offs

- [Teknisi lupa menandai tempo untuk transaksi dari agen] → Edit transaksi menyediakan checkbox tempo. Agen yang bertanya soal tempo ditunda ke change lanjutan.
- [Nama toko ditulis berbeda ("Toko Sinar" vs "toko sinar")] → Kelompokkan dengan `trim().toLowerCase()`, tampilkan ejaan dari transaksi tertua.
- [Ringkasan metode bayar dari `tambah-pembayaran-bertahap`] → Bila change itu sudah ada, `ringkasMetode` melewati utang aktif dan menghitung utang yang sudah lunas pada metode transaksinya.

## Migration Plan

1. Jalankan migrasi. Semua transaksi lama menjadi `tempo = false`.
2. Deploy. Rollback cukup dengan mengembalikan kode, karena kolom boleh tetap ada.
