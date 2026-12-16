# Tasks

## 1. Skema database

- [x] 1.1 Cek nama constraint status `jobs` yang sebenarnya lewat `pg_constraint`, lalu buat `supabase/migrations/20261216000000_alur_servis_teknisi.sql` sesuai design.md. Verifikasi: migrasi berjalan di Supabase lokal, insert pekerjaan tanpa status menghasilkan `diterima`, dan insert `harga_sparepart = -1` ditolak.

## 2. Domain status, tagihan, dan untung

- [x] 2.1 Perbarui `lib/domain/pekerjaan.ts`: tipe `StatusPekerjaan` enam nilai, `LABEL_STATUS` (Siap Diambil, Lunas), `STATUS_BERIKUTNYA`, `STATUS_AKTIF`, `bisaTungguSparepart`, `bisaBatal`, `totalTagihan`, dan `untungPekerjaan` berbasis total tagihan. Verifikasi: test di `lib/domain/domain.test.ts` mencakup setiap baris tabel transisi di design.md, Lunas/Batal tanpa status berikutnya, serta scenario untung Rp65.000, rugi Rp30.000, dan untung Rp185.000.
- [x] 2.2 Perbarui `hitungPeringatan`: piutang memakai `totalTagihan` untuk status `selesai`, margin memakai `totalTagihan` dan melewati pekerjaan `batal`, teks margin memakai kata "tagihan". Verifikasi: test untuk scenario piutang 5 hari, margin tipis Rp20.000, dan sparepart ditagihkan tanpa peringatan.

## 3. Server actions

- [x] 3.1 `buatPekerjaan` dan `ubahPekerjaan`: terima `harga_sparepart` (pesan "Harga sparepart tidak boleh negatif") dan kolom tanda terima (maks 200 karakter). Dropdown status `ubahPekerjaan` dibatasi ke `diterima | dikerjakan | menunggu_sparepart | selesai`. Verifikasi: test Zod untuk nilai negatif dan status `dibayar` yang ditolak.
- [x] 3.2 `majukanStatus`: pakai transisi baru, catat tanggal selesai saat ke `selesai`, dan pemasukan `totalTagihan` saat ke `dibayar`. Tambah aksi `tungguSparepart` dengan kunci optimistik. Verifikasi: test atau uji manual bahwa pekerjaan Rp300.000 + sparepart Rp120.000 mencatat pemasukan Rp420.000, dan klik ganda hanya mencatat satu.
- [x] 3.3 Aksi `batalkanPekerjaan(jobId, ongkosCek)` sesuai design.md keputusan 3, dengan pesan "Ongkos cek tidak boleh negatif". Verifikasi: batal Rp50.000 mencatat satu pemasukan Rp50.000, batal Rp0 tidak mencatat pemasukan, dan pekerjaan `dibayar` ditolak.

## 4. UI pekerjaan dan status

- [x] 4.1 `components/umum.tsx`, `components/tombol-status.tsx`, `components/grafik-status.tsx`: warna dan label untuk enam status, tombol utama sesuai tabel transisi, tombol "Tunggu Sparepart"/"Lanjut Kerjakan". Verifikasi: setiap status menampilkan label dan tombol yang benar di viewport 360 px.
- [x] 4.2 Detail pekerjaan `app/pekerjaan/[id]/page.tsx`: rincian "Jasa", "Sparepart", "Total tagihan", untung berbasis total tagihan, dan tombol "Batalkan Pekerjaan" dengan isian ongkos cek (tidak tampil untuk Lunas/Batal). Verifikasi: scenario rincian tagihan Rp270.000 dan batal Rp50.000 terlihat di viewport HP.
- [x] 4.3 Form `app/pekerjaan/baru/page.tsx` dan `components/aksi-pekerjaan.tsx`: isian "Harga sparepart ke pelanggan (Rp)" dan dropdown status terbatas. Verifikasi: simpan pekerjaan baru berstatus "Diterima" dengan harga sparepart Rp0.
- [x] 4.4 Beranda `app/page.tsx`, daftar `app/pekerjaan/page.tsx`, `app/catat/page.tsx`: "Pekerjaan aktif" (diterima, dikerjakan, menunggu sparepart), "Belum dibayar" berbasis total tagihan, dan pilihan pekerjaan Catat Cepat memakai `STATUS_AKTIF`. Verifikasi: scenario beranda "Pekerjaan aktif 2" dan "Belum dibayar Rp420.000" dengan data uji, serta pekerjaan Batal/Lunas tidak muncul di Catat Cepat.
- [x] 4.5 Pemakai `tarif_jasa` lainnya: `app/api/cron/mingguan/route.ts` dan `components/panel-ekspor-laporan.tsx` memakai `totalTagihan`. Verifikasi: `rg "tarif_jasa" app components lib` hanya menyisakan pemakaian yang memang berarti tarif jasa, bukan tagihan.

## 5. Agen

- [x] 5.1 `lib/agent/repo.ts` memfilter `STATUS_AKTIF` dan mengembalikan `status`. Deskripsi `cari_pekerjaan_aktif` di `lib/agent/agen.ts` diperbarui. Verifikasi: test di `lib/agent/agen.test.ts` bahwa pekerjaan `menunggu_sparepart` menjadi kandidat dan `batal`/`dibayar` tidak, serta keputusan Yakin tetap butuh tepat satu kandidat.

## 6. Nota pelanggan

- [x] 6.1 Buat `lib/domain/pesan-pelanggan.ts` berisi `nomorWa` (dipindah dari `panel-nota-wa.tsx`) dan `teksNota`. Verifikasi: test scenario nota dengan sparepart (Rp270.000), nota tanpa sparepart (tanpa baris "Sparepart"), dan "Pengeluaran tidak bocor" (teks tidak memuat Rp85.000 dan nama toko).
- [x] 6.2 Ubah `components/panel-nota-wa.tsx` dan pemanggilnya agar memakai `teksNota`, hanya mengirim nama item, dan menampilkan "Nota tersedia setelah pekerjaan siap diambil." untuk status sebelum Siap Diambil. Verifikasi: buka nota di viewport HP untuk pekerjaan Siap Diambil dan Dikerjakan.

## 7. Tanda terima servis

- [x] 7.1 Tambah `teksTandaTerima` di `lib/domain/pesan-pelanggan.ts`. Verifikasi: test bahwa teks memuat "Tanda Terima Servis", nama pelanggan, perangkat, hanya data penerimaan yang terisi, dan tanggal format `10 Des 2026`.
- [x] 7.2 Isian merek/tipe, nomor seri/IMEI, kelengkapan, dan kondisi awal di form baru dan form ubah. Bagian "Tanda Terima" di detail, termasuk "Belum ada data penerimaan." Verifikasi: scenario simpan data penerimaan di viewport HP.
- [x] 7.3 Foto perangkat: kompres dengan `kompresGambar`, unggah ke `struk/<uid>/perangkat/<uuid>.jpg`, kirim path lewat field tersembunyi, validasi prefix path di server, tampilkan lewat signed URL, dan tampilkan pesan gagal unggah dari spec. Verifikasi: unggah berhasil tampil di detail; dengan jaringan offline di DevTools pekerjaan tetap tersimpan dengan pesan gagal; path milik uid lain ditolak server.
- [x] 7.4 Tombol "Kirim Tanda Terima" membuka `wa.me` dengan `teksTandaTerima`. Tombol nonaktif dengan pesan "Isi no. HP pelanggan untuk mengirim tanda terima." bila no. HP kosong. Verifikasi: nomor "0812-3456-7890" menghasilkan `wa.me/6281234567890`.

## 8. Data contoh dan mode demo

- [x] 8.1 Perbarui `lib/contoh.ts` dan `lib/supabase/mock.ts`: minimal satu pekerjaan Diterima dengan data tanda terima, satu Menunggu Sparepart, satu Siap Diambil dengan harga sparepart, satu Lunas, dan satu Batal dengan ongkos cek. Verifikasi: tombol "Isi Data Contoh" menampilkan kelima status di daftar Pekerjaan.

## 9. Integrasi dan Definition of Done

- [ ] 9.1 Uji alur lengkap di viewport HP (360 px): buat pekerjaan + tanda terima + foto → Mulai Kerjakan → Tunggu Sparepart → kirim struk sparepart lewat agen (cocok ke pekerjaan itu) → Lanjut Kerjakan → Siap Diambil → nota → Lunas. Catat screenshot sebagai bukti.
- [x] 9.2 Checklist Definition of Done (constitution §8):
  - [x] Semua scenario di delta spec terpenuhi dan dibuktikan dengan test atau bukti manual yang dicatat
  - [x] `npm run lint`, `npm run typecheck`, dan `npm test` hijau
  - [x] Logika bisnis (transisi status, total tagihan, untung, peringatan, teks nota) punya unit test
  - [x] Alur utama yang disentuh diuji di viewport HP
  - [x] Tidak ada secret di diff dan tidak ada `console.error` baru di browser
  - [x] `npx @fission-ai/openspec validate perkuat-alur-servis-teknisi --strict` lolos
  - [x] Teks UI berbahasa Indonesia dan konsisten

## Workflow follow-up

- Archive `bangun-mvp-servismate` sebelum change ini di-archive, karena delta `pekerjaan-servis` dan `beranda-peringatan` memodifikasi requirement miliknya.
- Jalankan `qa-reality-checker` sampai berstatus READY, lalu `/openspec-archive-change`.
- Perbarui kolom Status di `docs/roadmap.md` setiap kali change berpindah tahap.
