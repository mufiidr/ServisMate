# Tasks

## 1. Hitungan total

- [x] 1.1 Perluas `totalCocok` di `lib/domain/otonomi.ts` dengan potongan dan biaya tambahan; verifikasi dengan unit test untuk diskon, ongkir, keduanya, diskon yang sudah termasuk, selisih yang tidak terjelaskan, dan toleransi Rp1
- [x] 1.2 Tambahkan `diskon` dan `biaya_lain` (bawaan 0) ke `HasilBacaStruk` di `lib/agent/skema.ts`; verifikasi dengan test bahwa hasil tanpa field ini tetap sah dan nilai negatif ditolak

## 2. Agen pembaca struk

- [ ] 2.1 Perbarui `PROMPT_STRUK` di `lib/agent/gemini.ts` sesuai design keputusan 2; verifikasi dengan membaca satu struk ber-TUNAI dan satu struk berdiskon memakai Gemini asli
- [x] 2.2 Pakai hitungan baru dan tampilkan rinciannya di langkah agen (`lib/agent/agen.ts`); verifikasi dengan test untuk ketiga teks langkah di spec
- [x] 2.3 Tambahkan test agen: struk berdiskon dari toko dikenal tersimpan otomatis; total yang berisi uang tunai tetap bertanya dan berstatus "Perlu Dicek"; nominal ≥ Rp1.000.000 tetap dikonfirmasi

## 3. Bukti akurasi

- [x] 3.1 Buat 10 struk baru beserta kunci jawabannya di `docs/uji-struk/` sebelum pengujian; verifikasi jumlah berkas dan hitungan tiap kunci
- [x] 3.2 Sesuaikan penilaian di `docs/uji-struk/uji.ts` untuk diskon dan biaya tambahan; verifikasi dengan mode tiruan
- [ ] 3.3 Minta persetujuan pengguna, lalu uji 40 struk dengan Gemini asli dan simpan hasilnya di berkas terpisah; verifikasi struk 16 benar, enam struk berdiskon tidak ditandai, total struk lama yang benar ≥ 29 dari 30, dan tidak ada total salah tanpa tanda
- [ ] 3.4 Perbarui `docs/uji-struk/README.md` dan proposal lomba dengan hasil uji ulang apa adanya; verifikasi angkanya sama dengan berkas hasil dan isi proposal tetap ≤ 10 halaman

## 4. Verifikasi akhir

- [ ] 4.1 Periksa di viewport 360 px bahwa Langkah Asisten dengan rincian potongan terbaca utuh; simpan tangkapan layar di `verifikasi.md`
- [ ] 4.2 Checklist Definition of Done constitution: semua scenario terbukti; `npm run lint`, `npm run typecheck`, `npm test`, dan `openspec validate --strict` hijau; tidak ada secret di diff atau `console.error` baru; teks UI berbahasa Indonesia; catat hasilnya di `verifikasi.md`

## Workflow follow-up

- Archive change ini setelah `bangun-mvp-servismate`, karena spec `pencatatan-transaksi` yang diubah berasal dari sana.
