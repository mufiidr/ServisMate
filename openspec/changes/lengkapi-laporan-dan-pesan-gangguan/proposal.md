# Proposal

## Why

Laporan dan kartu Tunai/Transfer di Riwayat hanya menghitung 200 transaksi terbaru, dan ringkasan mingguan hanya membaca 1.000 baris pertama dari semua pengguna. Angkanya salah tanpa peringatan begitu catatan bertambah. Selain itu, halaman tampak kosong saat layanan gangguan sehingga pengguna bisa mengira catatannya hilang, halaman yang tidak ditemukan berbahasa Inggris, dan pekerjaan tidak bisa dicari.

## What Changes

- Riwayat, laporan, CSV, dan ringkasan mingguan memakai semua transaksi. Daftar di layar tampil 100 baris dulu, dengan "Tampilkan lebih banyak".
- Saat data tidak bisa dibaca, halaman menampilkan pesan gangguan dan tombol "Coba Lagi", bukan data kosong.
- Halaman tidak ditemukan berbahasa Indonesia dengan jalan kembali.
- Halaman Pekerjaan mendapat kotak cari nama pelanggan atau perangkat.
- Halaman offline menjelaskan apa yang terjadi pada data dan memuat ulang sendiri saat internet kembali. Janji "bisa dibuka offline" di ajakan pasang dihapus.
- Kartu pekerjaan menaruh jadwal ambil di baris sendiri, dan pencarian tanpa hasil punya pesan yang tepat.

KF yang dicakup: KF-13 (riwayat dan ringkasan), KF-14 (PWA, hanya halaman offline), KF-17 (laporan modal), KF-21 (ringkasan mingguan).

Prioritas: **Nilai plus**. Nomor urut di `docs/roadmap.md`: 25.

### Out of scope

- Mencatat saat offline lalu mengirimnya nanti. Itu bagian `tambah-pwa-offline`.
- Jawaban chatbot saat layanan gangguan.
- Perubahan database.

### Aturan otonomi

Change ini tidak menyentuh agen AI. Aturan Yakin/Ragu/Berisiko tidak berubah.

## Capabilities

### New Capabilities

Tidak ada.

### Modified Capabilities

- `pencatatan-transaksi`: Riwayat dan laporan mencakup semua transaksi.
- `pekerjaan-servis`: pencarian dan tata letak kartu pekerjaan.
- `sesi-dan-navigasi`: layar gangguan, layar tidak ditemukan, dan halaman offline.
- `ringkasan-mingguan`: semua baris semua pengguna ikut dihitung.

## Impact

- **Kode:** `lib/data.ts`, `lib/supabase/`, `lib/domain/`, `app/riwayat`, `app/pekerjaan`, `app/offline`, `app/api/cron/mingguan`, `components/`, `public/sw.js`, serta `app/error.tsx` dan `app/not-found.tsx` yang baru.
- **Database:** tidak ada migrasi. Tidak ada dependensi baru.
