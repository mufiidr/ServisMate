# Tasks

## 1. Skema database

- [ ] 1.1 Buat `supabase/migrations/20261220000000_pemakaian_stok.sql` sesuai design.md keputusan 1, dengan pola `grant` yang sama seperti `20261213000000_izin_tabel.sql`. Verifikasi: insert `qty = 0` ditolak, pengguna lain tidak bisa membaca pemakaian (uji RLS), dan menghapus stok asal membuat `stock_item_id` menjadi null.

## 2. Domain

- [ ] 2.1 `modalStokPekerjaan`, `untungPekerjaan` dengan pemakaian, dan margin di `hitungPeringatan` (keputusan 3). Verifikasi: test scenario "Untung Rp170.000", peringatan margin Rp180.000 karena stok, dan test untung/margin lama tetap lolos.

## 3. Server actions dan data

- [ ] 3.1 `pakaiStok` dengan kunci optimistik dan kompensasi (keputusan 2). Verifikasi: test atau uji manual untuk pakai 2 dari 3, tolak 2 dari 1 dengan pesan "Stok Kapasitor 2uF hanya tersisa 1", pakai semua sisa (baris stok hilang, pemakaian tetap), dan tolak pekerjaan Lunas.
- [ ] 3.2 `kembalikanStok`, untuk stok asal yang masih ada dan yang sudah terhapus. Verifikasi: kedua scenario pengembalian, dan Riwayat tidak mendapat transaksi baru.
- [ ] 3.3 `pemakaianStok` di `lib/data.ts`, lalu sambungkan ke detail pekerjaan, daftar pekerjaan, dan beranda. Verifikasi: `npm run typecheck` dan untung di daftar sama dengan di detail.

## 4. UI

- [ ] 4.1 Detail pekerjaan: bagian "Sparepart dari stok" dan panel "Pakai dari Stok" (keputusan 4), target sentuh ≥ 44 px, select dan input berlabel. Verifikasi: scenario pakai kapasitor dan kembalikan di viewport 360 px, serta panel tersembunyi saat stok kosong.

## 5. Data contoh

- [ ] 5.1 `lib/contoh.ts` dan `lib/supabase/mock.ts`: satu pemakaian stok di pekerjaan contoh. Verifikasi: "Isi Data Contoh" menampilkan "Sparepart dari stok" dan untung yang sudah dipotong modal stok.

## 6. Integrasi dan Definition of Done

- [ ] 6.1 Uji alur di viewport HP: tambah stok di Atur → pakai untuk pekerjaan → untung turun dan stok berkurang → kembalikan → untung dan stok kembali. Simpan screenshot.
- [ ] 6.2 Perbarui baris #17 di `docs/roadmap.md` agar merujuk ke change ini. Verifikasi: tabel roadmap menampilkan nama change dan status yang benar.
- [ ] 6.3 Checklist Definition of Done (constitution §8):
  - [ ] Semua scenario di delta spec terpenuhi dan dibuktikan dengan test atau bukti manual yang dicatat
  - [ ] `npm run lint`, `npm run typecheck`, dan `npm test` hijau
  - [ ] Logika bisnis (modal stok, untung, margin) punya unit test
  - [ ] Alur utama diuji di viewport HP
  - [ ] Tidak ada secret di diff dan tidak ada `console.error` baru di browser
  - [ ] `npx @fission-ai/openspec validate pakai-stok-ke-pekerjaan --strict` lolos
  - [ ] Teks UI berbahasa Indonesia dan konsisten

## Workflow follow-up

- Archive setelah qa-reality-checker memberi status READY, sebaiknya setelah `bangun-mvp-servismate` dan `perkuat-alur-servis-teknisi` di-archive.
