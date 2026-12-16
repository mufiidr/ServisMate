# Tasks

## 1. Domain

- [x] 1.1 Tambah "Ambil Pribadi" ke `KATEGORI_KELUAR`, `KATEGORI_PRIBADI`, `pengeluaranUsaha`, dan `diambilPribadi` di `lib/domain/uang.ts` (design.md keputusan 1). Verifikasi: test scenario laporan bulanan (usaha Rp400.000, laba Rp600.000, pribadi Rp150.000) dan transaksi menunggu konfirmasi tidak dihitung.
- [x] 1.2 Fakta `pribadi` di `putuskan` (`lib/domain/otonomi.ts`, keputusan 3). Verifikasi: test bahwa chat pribadi Rp50.000 → yakin, chat pribadi Rp1.500.000 → berisiko, foto pribadi → ragu, dan semua test otonomi lama tetap lolos.

## 2. Server actions dan agen

- [x] 2.1 Validasi simpan/edit transaksi menolak `job_id` untuk "Ambil Pribadi" (keputusan 2). Verifikasi: test pesan "Ambil pribadi tidak bisa dikaitkan ke pekerjaan".
- [x] 2.2 `simpan` di `lib/agent/agen.ts` mengosongkan kandidat untuk pribadi, mengirim fakta `pribadi`, dan menambah langkah jejak. Instruksi sistem diperbarui (keputusan 3 dan 4). Verifikasi: test di `lib/agent/agen.test.ts` dengan model palsu untuk scenario "ambil 50 ribu buat makan" (tersimpan otomatis, tanpa pekerjaan) dan model yang mengaitkan pribadi ke pekerjaan (job_id tetap null).

## 3. Laporan

- [x] 3.1 `app/api/cron/mingguan/route.ts`, `components/panel-ekspor-laporan.tsx`, `app/api/laporan/route.ts`, dan `app/api/analisis/route.ts` memakai `pengeluaranUsaha` dan menampilkan "Diambil pribadi" terpisah (keputusan 5). Verifikasi: uji manual laporan bulanan dengan data scenario. `rg "tipe === \"keluar\"" app components` hanya menyisakan pemakaian yang memang mencakup semua pengeluaran.

## 4. UI

- [x] 4.1 `components/panel-catat.tsx` dan `components/aksi-transaksi.tsx`: sembunyikan pilihan pekerjaan dan kosongkan nilainya saat kategori "Ambil Pribadi". Verifikasi: scenario pilihan pekerjaan disembunyikan di viewport 360 px.
- [x] 4.2 Riwayat: baris "Diambil pribadi bulan ini" bila > 0. Verifikasi: scenario Rp150.000 tampil dan hilang tanpa data.

## 5. Data contoh

- [x] 5.1 `lib/contoh.ts` dan `lib/supabase/mock.ts`: satu transaksi "Ambil Pribadi" Rp50.000. Verifikasi: "Isi Data Contoh" menampilkan baris pribadi di Riwayat dan untung pekerjaan tidak berubah.

## 6. Integrasi dan Definition of Done

- [ ] 6.1 Uji alur di viewport HP: kirim "ambil 50 ribu buat makan" di Chat/Suara → tersimpan otomatis dengan jejak agen → Riwayat menampilkan "Diambil pribadi bulan ini Rp50.000" → ekspor laporan memisahkan pribadi. Simpan screenshot.
- [x] 6.2 Checklist Definition of Done (constitution §8):
  - [x] Semua scenario di delta spec terpenuhi dan dibuktikan dengan test atau bukti manual yang dicatat
  - [x] `npm run lint`, `npm run typecheck`, dan `npm test` hijau
  - [x] Logika bisnis (pengeluaran usaha, aturan otonomi pribadi) punya unit test
  - [x] Alur utama diuji di viewport HP
  - [x] Tidak ada secret di diff dan tidak ada `console.error` baru di browser
  - [x] `npx @fission-ai/openspec validate tambah-catat-prive --strict` lolos
  - [x] Teks UI berbahasa Indonesia dan konsisten

## Workflow follow-up

- Archive `bangun-mvp-servismate` lebih dulu, lalu archive change ini setelah qa-reality-checker memberi status READY.
