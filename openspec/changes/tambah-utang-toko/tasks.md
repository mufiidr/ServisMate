# Tasks

## 1. Skema database

- [ ] 1.1 Buat `supabase/migrations/20261218000000_utang_toko.sql` sesuai design.md keputusan 1. Verifikasi: insert pemasukan dengan `tempo = true` ditolak, dan `tempo_lunas` tanpa `tempo` ditolak.

## 2. Domain utang

- [x] 2.1 Buat `lib/domain/utang.ts` (`totalUtang`, `peringatanUtang`), lalu hubungkan ke `hitungPeringatan` dengan jenis `utang`. Verifikasi: test scenario "Utang ke toko Rp550.000", peringatan "Utang ke Toko Sinar Rp450.000, sudah 14 hari belum dibayar.", utang 5 hari tanpa peringatan, utang lunas tidak dihitung, dan pengelompokan nama toko tanpa beda huruf besar/kecil.
- [x] 2.2 Pastikan `untungPekerjaan` tetap menghitung pengeluaran tempo. Verifikasi: test scenario "Untung Rp180.000".

## 3. Server actions

- [x] 3.1 Simpan dan edit transaksi menerima `tempo` (diabaikan untuk pemasukan). Verifikasi: test Zod dan uji manual bahwa tempo pada pemasukan tidak tersimpan.
- [x] 3.2 Aksi `lunasiUtang(id)` dengan kunci optimistik (keputusan 2). Verifikasi: klik ganda hanya mengisi tanggal sekali, dan transaksi non-tempo ditolak dengan pesan "Transaksi ini bukan utang."

## 4. UI

- [x] 4.1 Checkbox "Belum dibayar (tempo)" di `components/panel-catat.tsx` dan `components/aksi-transaksi.tsx`, hanya untuk Pengeluaran. Verifikasi: scenario catat sparepart tempo di viewport 360 px.
- [x] 4.2 Riwayat: filter "Utang Toko", label "Tempo"/"Tempo · lunas …", tombol "Tandai Sudah Dibayar", dan state kosong "Tidak ada utang ke toko.". Verifikasi: scenario filter dan pelunasan di viewport HP.
- [x] 4.3 Beranda: kartu "Utang ke toko" dan peringatan utang lama. Verifikasi: scenario kartu Rp550.000 tampil dan hilang setelah semua lunas.

## 5. Data contoh

- [x] 5.1 `lib/contoh.ts` dan `lib/supabase/mock.ts`: satu pengeluaran tempo 15 hari lalu dari toko langganan. Verifikasi: "Isi Data Contoh" memunculkan kartu utang dan peringatannya.

## 6. Integrasi dan Definition of Done

- [x] 6.1 Uji alur di viewport HP: catat sparepart tempo untuk pekerjaan → untung pekerjaan terpotong → kartu utang tampil → Tandai Sudah Dibayar → kartu hilang. Bukti dicatat di `verifikasi.md`.
- [x] 6.2 Checklist Definition of Done (constitution §8):
  - [x] Semua scenario di delta spec terpenuhi dan dibuktikan dengan test atau bukti manual yang dicatat
  - [x] `npm run lint`, `npm run typecheck`, dan `npm test` hijau
  - [x] Logika bisnis (total utang, peringatan utang) punya unit test
  - [x] Alur utama diuji di viewport HP
  - [x] Tidak ada secret di diff dan tidak ada `console.error` baru di browser
  - [x] `npx @fission-ai/openspec validate tambah-utang-toko --strict` lolos
  - [x] Teks UI berbahasa Indonesia dan konsisten

## Workflow follow-up

- Archive setelah qa-reality-checker memberi status READY, sebaiknya setelah `bangun-mvp-servismate` di-archive.
