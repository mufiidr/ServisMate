# Tasks

## 1. Skema database

- [ ] 1.1 Buat `supabase/migrations/20261217000000_metode_bayar.sql` sesuai design.md keputusan 6. Verifikasi: insert transaksi tanpa metode menghasilkan `tunai`, dan `metode = 'ovo'` ditolak.

## 2. Domain pembayaran

- [x] 2.1 Tambah `sudahDibayar` dan `sisaTagihan` di `lib/domain/pekerjaan.ts`. Ubah piutang di `hitungPeringatan` agar memakai sisa dan melewati sisa Rp0. Verifikasi: test di `lib/domain/domain.test.ts` untuk scenario sisa Rp170.000, piutang Rp200.000 setelah DP, transaksi menunggu konfirmasi tidak dihitung, dan sisa Rp0 tanpa peringatan.
- [x] 2.2 Tambah `METODE_BAYAR`, `LABEL_METODE`, dan `ringkasMetode` di `lib/domain/uang.ts`. Verifikasi: test scenario "Tunai Rp215.000" dan "Transfer/QRIS Rp170.000".
- [x] 2.3 Perbarui `teksNota` di `lib/domain/pesan-pelanggan.ts` dengan `sudahDibayar`. Verifikasi: test scenario "Nota setelah DP" dan dua scenario nota lama tetap lolos.

## 3. Server actions

- [x] 3.1 Aksi `catatPembayaran` sesuai design.md keputusan 2, termasuk lunas otomatis dan pengecekan ulang setelah insert. Verifikasi: test atau uji manual untuk DP Rp100.000, tolak Rp200.000 saat sisa Rp170.000, tolak Rp0, tolak tagihan Rp0, dan pelunasan Rp170.000 pada status Siap Diambil yang mengubah status menjadi Lunas.
- [x] 3.2 `majukanStatus` mencatat sisa (keputusan 3). Verifikasi: Lunas setelah DP mencatat Rp170.000, Lunas dengan sisa Rp0 tidak mencatat apa pun, dan klik ganda hanya mencatat satu.
- [x] 3.3 `batalkanPekerjaan` memperhitungkan DP (keputusan 4). Verifikasi: DP Rp100.000 + ongkos Rp50.000 menghasilkan pengeluaran "Pengembalian ke Pelanggan" Rp50.000 dan pesan "Kembalikan Rp50.000 ke pelanggan"; DP Rp30.000 + ongkos Rp50.000 mencatat pemasukan Rp20.000.
- [x] 3.4 `ubahPekerjaan` menolak tagihan di bawah yang sudah dibayar (keputusan 5). Verifikasi: test pesan "Total tagihan tidak boleh lebih kecil dari yang sudah dibayar (Rp100.000)".
- [x] 3.5 Simpan transaksi manual dan edit transaksi menerima `metode`. Transaksi dari agen memakai default. Verifikasi: test Zod untuk metode tidak valid.

## 4. UI

- [x] 4.1 Detail pekerjaan: baris "Sudah dibayar" dan "Sisa tagihan", serta panel "Catat Pembayaran" (nominal dengan tombol cepat, metode, tanggal) yang disembunyikan untuk Lunas/Batal. Verifikasi: scenario DP dan pelunasan di viewport 360 px, target sentuh ≥ 44 px.
- [x] 4.2 Pilihan metode di `components/panel-catat.tsx` dan `components/aksi-transaksi.tsx`, label metode di daftar Riwayat, dan ringkasan "Tunai"/"Transfer/QRIS" di `app/riwayat/page.tsx`. Verifikasi: scenario catat pengeluaran lewat transfer di viewport HP.
- [x] 4.3 Beranda `app/page.tsx` memakai sisa untuk "Belum dibayar". Verifikasi: scenario "Belum dibayar Rp320.000".
- [x] 4.4 Nota WA (`components/panel-nota-wa.tsx`) mengirim `sudahDibayar`. Verifikasi: buka nota pekerjaan dengan DP di viewport HP.
- [x] 4.5 Pemakai piutang lain: `app/api/cron/mingguan/route.ts`, `components/panel-ekspor-laporan.tsx`, `app/api/analisis/route.ts` memakai `sisaTagihan`. Verifikasi: `rg "totalTagihan" app components` hanya menyisakan tampilan tagihan, bukan perhitungan piutang.

## 5. Data contoh

- [x] 5.1 `lib/contoh.ts` dan `lib/supabase/mock.ts`: DP Rp100.000 via QRIS di pekerjaan HP Andi (Menunggu Sparepart); Kulkas Pak Budi tetap tanpa DP agar piutang Rp300.000 di skenario demo tidak berubah. Verifikasi: "Isi Data Contoh" menampilkan sisa tagihan di detail dan ringkasan metode di Riwayat.

## 6. Integrasi dan Definition of Done

- [x] 6.1 Uji alur di viewport HP (360 px): buat pekerjaan → DP Rp100.000 tunai → Siap Diambil → nota menampilkan sisa → pelunasan QRIS → status Lunas → Riwayat menampilkan dua pemasukan dan ringkasan per metode. Bukti dicatat di `verifikasi.md`.
- [x] 6.2 Checklist Definition of Done (constitution §8):
  - [x] Semua scenario di delta spec terpenuhi dan dibuktikan dengan test atau bukti manual yang dicatat
  - [x] `npm run lint`, `npm run typecheck`, dan `npm test` hijau
  - [x] Logika bisnis (sisa tagihan, pembayaran, batal setelah DP, ringkasan metode) punya unit test
  - [x] Alur utama diuji di viewport HP
  - [x] Tidak ada secret di diff dan tidak ada `console.error` baru di browser
  - [x] `npx @fission-ai/openspec validate tambah-pembayaran-bertahap --strict` lolos
  - [x] Teks UI berbahasa Indonesia dan konsisten

## Workflow follow-up

- Archive `bangun-mvp-servismate` dan `perkuat-alur-servis-teknisi` lebih dulu, lalu archive change ini setelah qa-reality-checker memberi status READY.
