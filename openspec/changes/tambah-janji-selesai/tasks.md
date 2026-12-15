# Tasks

## 1. Skema database

- [ ] 1.1 Buat `supabase/migrations/20261219000000_janji_selesai.sql` sesuai design.md keputusan 1. Verifikasi: insert dengan janji sebelum `tanggal_masuk` ditolak, dan janji null diterima.

## 2. Domain

- [x] 2.1 Validasi `janji_selesai` di `lib/domain/form-pekerjaan.ts`. Verifikasi: test untuk string kosong → null, tanggal tidak valid ditolak, dan pesan "Janji selesai tidak boleh sebelum tanggal masuk".
- [x] 2.2 Peringatan `janji` dan `belum_diambil` di `hitungPeringatan` (keputusan 2). Verifikasi: test scenario "lewat janji 2 hari (janji 13 Des 2026)", janji hari ini tanpa peringatan, Siap Diambil tanpa peringatan janji, belum diambil 30 hari, dan 10 hari tanpa peringatan.
- [x] 2.3 `teksPengingatAmbil` dan baris "Perkiraan selesai" di `teksTandaTerima` (keputusan 3 dan 4). Verifikasi: test scenario pengingat dengan Rp300.000, tanpa nominal, dan tanda terima dengan/tanpa janji.

## 3. Server actions

- [x] 3.1 `buatPekerjaan` dan `ubahPekerjaan` menyimpan `janji_selesai`. Verifikasi: uji manual simpan dengan janji, tanpa janji, dan ubah janji.

## 4. UI

- [x] 4.1 Isian "Janji selesai" (input `date`, berlabel) di form baru dan form ubah. Verifikasi: scenario simpan janji di viewport 360 px.
- [x] 4.2 Teks "Janji 18 Des 2026" di detail dan daftar pekerjaan, disembunyikan setelah Siap Diambil. Verifikasi: scenario tampil dan hilang.
- [x] 4.3 Beranda: tampilkan peringatan `janji` dan `belum_diambil`, dengan tombol "Ingatkan via WA" (≥ 44 px) yang membuka `urlWa`. Verifikasi: scenario dengan dan tanpa no. HP di viewport HP.

## 5. Data contoh

- [x] 5.1 `lib/contoh.ts` dan `lib/supabase/mock.ts`: satu pekerjaan Dikerjakan yang lewat janji 2 hari dan satu pekerjaan Siap Diambil 30 hari lalu. Verifikasi: "Isi Data Contoh" menampilkan kedua peringatan.

## 6. Integrasi dan Definition of Done

- [x] 6.1 Uji alur di viewport HP: buat pekerjaan dengan janji → kirim tanda terima (memuat perkiraan selesai) → ubah tanggal di data uji agar lewat janji → peringatan muncul → Siap Diambil → peringatan janji hilang. Bukti dicatat di `verifikasi.md`.
- [x] 6.2 Checklist Definition of Done (constitution §8):
  - [x] Semua scenario di delta spec terpenuhi dan dibuktikan dengan test atau bukti manual yang dicatat
  - [x] `npm run lint`, `npm run typecheck`, dan `npm test` hijau
  - [x] Logika bisnis (peringatan janji, barang belum diambil, teks pengingat) punya unit test
  - [x] Alur utama diuji di viewport HP
  - [x] Tidak ada secret di diff dan tidak ada `console.error` baru di browser
  - [x] `npx @fission-ai/openspec validate tambah-janji-selesai --strict` lolos
  - [x] Teks UI berbahasa Indonesia dan konsisten

## Workflow follow-up

- Archive setelah qa-reality-checker memberi status READY, sebaiknya setelah `bangun-mvp-servismate` dan `perkuat-alur-servis-teknisi` di-archive.
