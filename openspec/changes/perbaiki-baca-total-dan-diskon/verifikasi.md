# Verifikasi perbaiki-baca-total-dan-diskon

Tanggal: 31 Des 2026 · Status: **belum selesai**, uji dengan Gemini asli belum dijalankan.

## Otomatis

- `npm test`: 316 test lolos (30 berkas). `npm run lint` dan `npm run typecheck` bersih. `openspec validate --all --strict`: 18 lolos.
- Hitungan total: diskon, ongkir, keduanya, selisih yang tidak terjelaskan, dan toleransi Rp1.
- Agen dengan model palsu:
  - Struk berdiskon Rp80.000 dari toko dikenal → tersimpan otomatis, dengan langkah "Membaca struk (2 barang, potongan Rp5.000, total Rp80.000)".
  - Ongkir Rp15.000 → cocok, tidak menjadi barang, dan muncul sebagai "biaya tambahan Rp15.000".
  - Uang tunai Rp150.000 terbaca sebagai total → bertanya dan "Perlu Dicek".
  - Total Rp1.000.000 setelah diskon → tetap wajib dikonfirmasi.
- Skrip uji struk dengan bacaan tiruan: 40 struk dinilai, dan hanya satu total yang sengaja disalahkan yang ditandai.

## Manual di viewport HP

- 360×800, server lokal, Riwayat → Langkah Asisten: teks terpanjang "Membaca struk (2 barang, potongan Rp10.000, biaya tambahan Rp12.000, total Rp195.000)" turun menjadi tiga baris tanpa meluap (tepi kanan 316 dari 360 px). Teks ini disisipkan sementara di halaman, bukan hasil bacaan asli. Konsol browser bersih.

## Belum dibuktikan

- Perintah baca yang baru dengan Gemini asli (tugas 2.1) dan uji 40 struk (tugas 3.3).
- Tangkapan layar dari struk berdiskon asli (tugas 4.1).
