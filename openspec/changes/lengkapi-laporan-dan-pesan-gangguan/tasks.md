# Tasks

## 1. Angka dari semua catatan

- [x] 1.1 Buat `semuaBaris` dan pakai di `lib/data.ts` serta cron mingguan. Verifikasi: test dengan lebih dari 1.000 baris.
- [x] 1.2 Susun angka laporan dan baris CSV di server dari semua transaksi. Verifikasi: test laporan dengan lebih dari 200 transaksi.
- [x] 1.3 Riwayat menampilkan 100 baris dengan "Tampilkan lebih banyak". Verifikasi: uji layar 360 px dengan lebih dari 200 transaksi.

## 2. Pesan yang jelas

- [x] 2.1 Pembacaan saat gangguan menuju `app/error.tsx`. Verifikasi: test `lib/data.ts` dan uji layar dengan layanan dimatikan.
- [x] 2.2 Isian Catat tetap ada saat gagal. Verifikasi: uji layar dengan layanan dimatikan.
- [x] 2.3 Buat `app/not-found.tsx`. Verifikasi: alamat salah dan pekerjaan yang tidak ada.
- [x] 2.4 Perbarui halaman offline, ajakan pasang, dan versi cache. Verifikasi: event `online` memuat ulang halaman.

## 3. Pekerjaan

- [x] 3.1 Tambah pencarian. Verifikasi: test pencocokan dan uji layar 360 px.
- [x] 3.2 Pindahkan jadwal ambil ke baris sendiri. Verifikasi: uji layar 360 px.

## 4. Penutup

- [x] 4.1 Pulihkan 11 baris tabel `docs/roadmap.md` yang rusak. Verifikasi: isi sama dengan commit `9d66c55` kecuali status.
- [x] 4.2 Definition of Done (constitution §8): lint, typecheck, test, build, `validate --strict`, tidak ada secret di diff.
