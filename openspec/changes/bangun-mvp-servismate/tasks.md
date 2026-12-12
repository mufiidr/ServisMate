# Tasks

## 1. Fondasi

- [x] 1.1 Scaffold Next.js 16 + Tailwind + Vitest; verifikasi `npm run typecheck` dan `npm test` berjalan
- [x] 1.2 Konfigurasi Supabase lokal (anonymous sign-in aktif, layanan tak terpakai mati); verifikasi `npx supabase start` sukses
- [x] 1.3 Migrasi skema + RLS + bucket `struk`; verifikasi `npx supabase db reset` tanpa error
- [x] 1.4 Client Supabase server/browser + `proxy.ts` sesi anonim; verifikasi kunjungan pertama membuat user anonim
- [x] 1.5 `.env.example` + dokumentasi menjalankan lokal di README; verifikasi langkah README bisa diikuti

## 2. Domain (fungsi murni + test)

- [x] 2.1 Format rupiah, hitung untung pekerjaan, validasi subtotal vs total; verifikasi unit test lolos
- [x] 2.2 Keputusan otonomi yakin/ragu/berisiko; verifikasi test untuk setiap scenario otonomi di spec
- [x] 2.3 Peringatan piutang, margin tipis, dan tren biaya; verifikasi test dengan angka dari spec

## 3. Pekerjaan dan transaksi

- [x] 3.1 Halaman Pekerjaan: daftar, form baru, detail dengan untung dan ubah status; verifikasi scenario spec pekerjaan-servis di browser
- [x] 3.2 Catat Cepat; verifikasi transaksi Rp20.000 muncul di Riwayat
- [x] 3.3 Riwayat dengan pencarian, filter, penanda kuning, dan jejak agen; verifikasi filter Perlu Dicek

## 4. Agen

- [x] 4.1 Tools agen + loop Gemini + penanganan error; verifikasi unit test loop dengan model tiruan
- [x] 4.2 Route `/api/agen` untuk foto dan teks; verifikasi pesan "Agen AI belum diaktifkan…" saat kunci kosong
- [ ] 4.3 UI Foto Struk (kompres, unggah, struk contoh) dan Chat/Suara; verifikasi berkas yang diunggah ≤ 1600 px
- [x] 4.4 Kartu pertanyaan + jawab + belajar + batalkan duplikat; verifikasi aturan tersimpan dan transaksi diperbarui

## 5. Beranda, data contoh, PWA

- [x] 5.1 Beranda: kartu ringkas, peringatan, pertanyaan terbuka; verifikasi dengan data contoh
- [x] 5.2 Aksi Isi Data Contoh; verifikasi tidak menduplikasi data
- [x] 5.3 Manifest, ikon, service worker, halaman offline; verifikasi manifest valid di browser

## 6. Integrasi

- [x] 6.1 Uji alur utama di viewport 375×812; verifikasi tidak ada error console
- [x] 6.2 `npm run lint`, `npm run typecheck`, `npm test`, `openspec validate bangun-mvp-servismate --strict` hijau

## Workflow follow-up

- Uji skenario demo agen dengan GEMINI_API_KEY asli, lalu minta qa-reality-checker membuat qa-report.md.
- Archive change setelah QA berstatus READY.
