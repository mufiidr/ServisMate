# Tasks

## 1. Logika domain

- [x] 1.1 Tambah `gabungNomor`, `pisahNomor`, dan `KODE_NEGARA` (+62) di `lib/domain/pesan-pelanggan.ts`, plus test (awalan 0, sudah 62, kosong)
- [x] 1.2 Tambah `JENIS_PERANGKAT` di `lib/domain/pekerjaan.ts` dan `labelKategori` di `lib/domain/uang.ts`, plus test
- [x] 1.3 Ganti teks janji: pesan `tolakJanji` dan peringatan beranda menjadi "jadwal pengambilan", perbarui test

## 2. Komponen isian

- [x] 2.1 Buat `IsianRupiah` (awalan Rp, titik otomatis, akhiran ,00, hidden input integer)
- [x] 2.2 Buat `IsianTelepon` (select bendera + kode, input nomor lokal) dan normalisasi `kode_negara` + `no_hp` di server action buat/ubah pekerjaan
- [x] 2.3 Buat `IsianPerangkat` (select + teks "Lainnya", nilai awal untuk perangkat di luar daftar)

## 3. Form pekerjaan

- [x] 3.1 Pakai ketiga komponen dan label baru di `app/pekerjaan/baru/page.tsx`
- [x] 3.2 Pakai komponen dan label yang sama di form ubah `components/aksi-pekerjaan.tsx`
- [x] 3.3 Tata ulang `components/isian-tanda-terima.tsx`: judul "Tanda Terima", label baru, tombol foto dengan pratinjau
- [x] 3.4 Ganti lencana "Janji <tgl>" menjadi "Jadwal ambil <tgl>" di daftar dan detail pekerjaan, serta label di tanda terima/nota

## 4. Teks spare part

- [x] 4.1 Ganti semua teks UI "sparepart" menjadi "spare part" dan tampilkan kategori lewat `labelKategori` (riwayat, select kategori, ekspor)

## 5. Beranda

- [x] 5.1 Ubah `Hero` menjadi kartu saldo Keuntungan Bersih (Uang Masuk, Uang Keluar, Untung dari pekerjaan, label Rugi Bersih)
- [x] 5.2 Tambah tombol mata sembunyikan nominal dengan `localStorage` yang aman
- [x] 5.3 Tambah kartu "Belum Dibayar Pelanggan" (total, jumlah, 3 teratas, Lihat semua) dan posisinya di mobile/desktop

## 6. Verifikasi

- [x] 6.1 `npm run lint`, `npm run typecheck`, `npm test`, `openspec validate --strict` lolos
- [x] 6.2 Cek di viewport HP (375px), tablet, dan desktop: form pekerjaan baru/ubah, tanda terima, beranda dengan data contoh
- [x] 6.3 Jalankan setiap scenario delta spec secara manual dan catat di `verifikasi.md`

## Workflow follow-up

- Review qa-reality-checker, lalu `/openspec-archive-change`.
