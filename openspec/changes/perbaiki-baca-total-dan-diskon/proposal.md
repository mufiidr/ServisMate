# Proposal

## Why

Uji 30 struk sintetis pada 31 Desember 2026 (`docs/uji-struk/`) menemukan dua masalah pembacaan:

1. **Uang tunai terbaca sebagai total.** Pada struk 16, asisten mencatat Rp150.000 (baris TUNAI), padahal totalnya Rp113.000. Struk itu ditandai karena tidak cocok dengan jumlah barang, tetapi nominal di kartu pertanyaan tetap salah.
2. **Struk berdiskon selalu dianggap tidak cocok.** Enam struk dengan total yang benar ikut berstatus "Perlu Dicek" karena potongan harga tidak punya tempat di hasil bacaan. Akibatnya, struk berdiskon tidak pernah bisa tersimpan otomatis.

## What Changes

- Asisten membedakan total belanja dari uang yang dibayarkan dan uang kembalian.
- Potongan harga dan biaya tambahan (ongkir, pajak, admin) dibaca terpisah dari barang.
- Pencocokan total menjadi: jumlah barang − potongan + biaya tambahan = total.
- Potongan dan biaya tambahan tampil di "Langkah Asisten" agar teknisi tahu asal angkanya.
- Ongkir tidak lagi tersimpan sebagai barang, sehingga tidak masuk riwayat harga spare part.

**Fitur:** KF-04 (ekstraksi AI dan penanda kuning). **Prioritas:** Wajib, karena memperbaiki fitur wajib yang sudah ada.

**Aturan otonomi** tidak berubah. Dampaknya hanya pada fakta "total cocok":

- **Yakin:** struk berdiskon yang hitungannya cocok kini boleh tersimpan otomatis bila tokonya dikenal, tepat satu pekerjaan cocok, dan angkanya jelas.
- **Ragu:** hitungan yang tetap tidak cocok masih ditanyakan dan berstatus "Perlu Dicek".
- **Berisiko:** struk ganda dan nominal ≥ Rp1.000.000 tetap wajib dikonfirmasi.

**Di luar cakupan:**

- Mengganti total secara otomatis dengan hasil hitungan server.
- Mengubah total dari kartu pertanyaan.
- Mempercepat proses baca struk (median uji sekitar 22 detik).
- Nilai keyakinan model yang pada uji ini tidak pernah turun di bawah batas, termasuk pada struk yang salah.
- Memperbaiki transaksi yang sudah tersimpan.

## Capabilities

### New Capabilities

Tidak ada.

### Modified Capabilities

- `pencatatan-transaksi`: validasi total memperhitungkan potongan dan biaya tambahan; total dibedakan dari uang pembayaran; rinciannya tampil di Langkah Asisten.

## Impact

- **Kode:** `lib/agent/gemini.ts` (perintah baca struk), `lib/agent/skema.ts`, `lib/agent/agen.ts`, `lib/domain/otonomi.ts`, beserta test-nya.
- **Skrip uji:** `docs/uji-struk/`.
- **Database, API, dan dependensi:** tidak ada perubahan. Rincian baru tersimpan di kolom JSON `receipts.hasil_ekstraksi` yang sudah ada.
- **Constitution §5:** aturan "jumlah subtotal item dibandingkan dengan total" tetap berlaku, dengan potongan dan biaya yang tertulis di struk ikut dihitung. Bila tim menganggap ini mengubah aturan, constitution perlu diamandemen lebih dulu lewat PR tersendiri.
- **Proposal lomba:** Tabel 8 dan batasan di bagian G baru boleh diperbarui setelah uji ulang.
