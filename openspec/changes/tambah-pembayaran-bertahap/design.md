# Design

## Context

- `majukanStatus` (`app/actions.ts`) mencatat satu transaksi `masuk` sebesar `totalTagihan` saat status menjadi `dibayar`, dengan kunci optimistik pada status lama.
- `batalkanPekerjaan` mencatat transaksi `masuk` sebesar ongkos cek tanpa melihat pembayaran sebelumnya.
- Piutang dihitung sebagai `totalTagihan` pekerjaan berstatus `selesai` di `app/page.tsx`, `hitungPeringatan` (`lib/domain/pekerjaan.ts`), `app/api/cron/mingguan/route.ts`, dan `components/panel-ekspor-laporan.tsx`.
- Pemasukan yang dikaitkan ke pekerjaan sudah bisa dicatat lewat Catat Cepat, tetapi tidak mengurangi piutang dan ikut tercatat ulang saat Lunas.
- `untungPekerjaan` = total tagihan − pengeluaran terkait. Nilai ini tidak bergantung pada pembayaran, dan change ini tidak mengubahnya.
- Tabel `transactions` belum punya kolom metode bayar.

## Goals / Non-Goals

**Goals:**
- Satu sumber kebenaran untuk "sudah dibayar" dan "sisa tagihan" di `lib/domain/pekerjaan.ts`, dipakai semua halaman, cron, laporan, dan nota.
- Data lama tetap benar tanpa migrasi data. Pekerjaan `dibayar` yang lama sudah punya pemasukan penuh sehingga sisanya Rp0.

**Non-Goals:**
- Tidak ada tabel `payments` terpisah.
- Tidak ada perubahan pada agen dan aturan otonomi.

## Decisions

### 1. Pembayaran = transaksi `masuk` yang dikaitkan ke pekerjaan
`sudahDibayar(jobId, transaksi)` = jumlah `total` transaksi `tipe = 'masuk'` dengan `job_id = jobId` dan `menunggu_konfirmasi = false`. `sisaTagihan(job, transaksi) = totalTagihan(job) − sudahDibayar(...)`.
- **Alasan:** pemasukan yang dikaitkan ke pekerjaan memang uang dari pelanggan untuk pekerjaan itu. Riwayat, ekspor, dan laporan modal otomatis ikut benar. Pemasukan yang selama ini dicatat manual lewat Catat Cepat langsung terhitung sebagai pembayaran, sehingga celah "tercatat dua kali" tertutup.
- **Alternatif ditolak:** tabel `payments`. Data jadi terpecah di dua tempat, dan setiap pembayaran tetap butuh transaksi agar laporan kas benar.

### 2. Aksi `catatPembayaran(jobId, nominal, metode, tanggal)`
- Validasi Zod: nominal bulat > 0, metode ∈ `tunai | transfer | qris`, tanggal ISO opsional.
- Baca pekerjaan dan transaksinya, tolak bila status `dibayar`/`batal`, bila total tagihan Rp0, atau bila nominal > sisa (pesan dari spec).
- Insert transaksi `masuk`, kategori "Ongkos Servis", `input_method: 'manual'`, `toko: pelanggan`, `metode`.
- Bila sisa menjadi 0 dan status `selesai`, update status ke `dibayar` dengan kunci `.eq('status','selesai')`. Pemasukan tidak dicatat ulang.
- **Risiko balapan:** dua pembayaran bersamaan bisa melebihi sisa. Tingkat risikonya rendah karena hanya ada satu pengguna per akun. Mitigasinya: setelah insert, hitung ulang sisa. Bila negatif, hapus transaksi baru dan kembalikan pesan "Pembayaran melebihi sisa tagihan …".

### 3. `majukanStatus` ke `dibayar` mencatat sisa
Ganti `tagihan` dengan `sisaTagihan`. Insert hanya bila sisa > 0. Kunci optimistik yang ada tetap mencegah klik ganda.

### 4. Batal setelah DP
Di `batalkanPekerjaan`: `dibayar = sudahDibayar(...)`, `kurang = ongkos − dibayar`.
- `kurang > 0`: insert `masuk` sebesar `kurang`.
- `kurang < 0`: insert `keluar` sebesar `−kurang`, kategori "Pengembalian ke Pelanggan", `job_id = null`, `input_method: 'sistem'`, lalu kembalikan pesan "Kembalikan Rp… ke pelanggan".
- **Kenapa `job_id = null` untuk pengembalian:** untung pekerjaan batal tetap = ongkos cek − pengeluaran sparepart, tidak terpotong oleh pengembalian. Arus kas global tetap benar (DP masuk, pengembalian keluar).
- "Pengembalian ke Pelanggan" bukan kategori yang bisa dipilih pengguna. Riwayat cukup menampilkannya apa adanya.

### 5. Validasi tagihan di `ubahPekerjaan`
Setelah parse, bila `tarif_jasa + harga_sparepart < sudahDibayar`, tolak dengan pesan dari spec.

### 6. Metode bayar
Migrasi `20261217000000_metode_bayar.sql`:
```sql
alter table public.transactions
  add column if not exists metode text not null default 'tunai'
  check (metode in ('tunai', 'transfer', 'qris'));
```
RLS `transactions` yang ada sudah berlaku untuk kolom baru. Konstanta `METODE_BAYAR` dan `LABEL_METODE` di `lib/domain/uang.ts`. Ringkasan Riwayat dihitung dengan fungsi murni `ringkasMetode(transaksi, bulan)` → `{ tunai, nonTunai }`.

### 7. Nota
`DataNota` mendapat `sudahDibayar`. `teksNota` menambahkan "Sudah dibayar" dan "Sisa" bila `0 < sudahDibayar < total` dan status bukan `dibayar`, dengan status "Menunggu Pelunasan". Status "LUNAS" tetap untuk `dibayar`.

## Risks / Trade-offs

- [Pemasukan "Lainnya" yang dikaitkan ke pekerjaan ikut dihitung sebagai pembayaran] → Sesuai arti "uang dari pekerjaan ini". Didokumentasikan di keterangan form Catat Cepat ("Pemasukan yang dikaitkan ke pekerjaan dihitung sebagai pembayaran pelanggan").
- [Pengembalian ke pelanggan terhitung sebagai pengeluaran di laporan bulanan] → Arus kasnya memang keluar. Karena DP-nya juga terhitung sebagai pemasukan, angka bersihnya benar.
- [Klaim garansi dengan biaya tambahan] → Tetap pengeluaran (`keluar`), jadi tidak memengaruhi `sudahDibayar`.

## Migration Plan

1. Jalankan migrasi metode bayar (aman diulang karena `if not exists`).
2. Deploy kode. Data lama: semua transaksi menjadi "Tunai". Pekerjaan `dibayar` lama bersisa Rp0, dan pekerjaan `selesai` lama tanpa pemasukan bersisa sebesar total tagihan, sama seperti sebelumnya.
3. Rollback: kembalikan kode. Kolom `metode` boleh dibiarkan.
