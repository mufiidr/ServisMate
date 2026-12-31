# Verifikasi perbaiki-baca-total-dan-diskon

Tanggal: 31 Des 2026 · Status: semua tugas selesai di branch; belum digabung ke `main`.

## Otomatis

- `npm test`: 316 test lolos (30 berkas). `npm run lint` dan `npm run typecheck` bersih. `openspec validate --all --strict`: 18 lolos.
- Hitungan total: diskon, ongkir, keduanya, selisih yang tidak terjelaskan, dan toleransi Rp1.
- Agen dengan model palsu:
  - Struk berdiskon Rp80.000 dari toko dikenal → tersimpan otomatis, dengan langkah "Membaca struk (2 barang, potongan Rp5.000, total Rp80.000)".
  - Ongkir Rp15.000 → cocok, tidak menjadi barang, dan muncul sebagai "biaya tambahan Rp15.000".
  - Uang tunai Rp150.000 terbaca sebagai total → bertanya dan "Perlu Dicek".
  - Total Rp1.000.000 setelah diskon → tetap wajib dikonfirmasi.
- Skrip uji struk dengan bacaan tiruan: 42 struk dinilai, dan hanya satu total yang sengaja disalahkan yang ditandai.

## Gemini asli

- 42 struk (`docs/uji-struk/hasil-3.json`): total, tanggal, toko, barang, serta diskon dan biaya benar semua; tidak ada yang ditandai. Putaran sebelumnya (`hasil-2.json`, 40 struk) menandai struk 36 karena "Anda hemat" terbaca sebagai diskon, lalu perintah baca diperjelas.
- Struk 16 (SUBTOTAL, ONGKIR, TOTAL Rp113.000, TUNAI Rp150.000) terbaca Rp113.000. Enam struk lama berdiskon tidak ditandai. Struk 36 dan 41 (diskon sudah di harga barang) tidak ditandai.

## Manual di viewport HP

- 360×800, server lokal (database tiruan) dengan Gemini asli: unggah struk 32 → asisten bertanya karena toko baru dan belum ada pekerjaan, bukan karena hitungan → jawab "Stok spare part" → tersimpan Rp195.000 tanpa "Perlu Dicek".
- Langkah Asisten: "Membaca struk (2 barang, potongan Rp10.000, biaya tambahan Rp12.000, total Rp195.000)" terbaca utuh dalam tiga baris tanpa meluap.

![Langkah Asisten di layar 360 px](langkah-asisten-360.jpg)

## Definition of Done

- Semua scenario terbukti oleh test atau uji di atas; lint, typecheck, test, dan validasi spec hijau.
- Tidak ada secret atau `console.error` baru di diff. Teks UI berbahasa Indonesia. Tidak ada perubahan database.

## Batas bukti

- Penyimpanan otomatis struk berdiskon hanya dibuktikan dengan model palsu.
- Belum dicoba di aplikasi online, dengan foto kamera asli, atau tulisan tangan asli.
