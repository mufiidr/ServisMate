# Design

## Context

Motivasi ada di `proposal.md`. Kondisi kode saat ini:

- `HasilBacaStruk` (`lib/agent/skema.ts`) dipakai sebagai skema jawaban Gemini sekaligus validasi server. Isinya hanya item dan total, tanpa tempat untuk diskon atau ongkir.
- `PROMPT_STRUK` (`lib/agent/gemini.ts`) tidak menyebut baris TUNAI dan KEMBALI.
- `totalCocok` (`lib/domain/otonomi.ts`) hanya menjumlahkan item. Pemanggilnya satu: `bacaStruk` di `lib/agent/agen.ts`.
- Pada uji, ongkir muncul sebagai item sehingga hitungannya cocok. Diskon dihilangkan, atau ditulis sebagai item positif atau Rp0, karena `subtotal` tidak boleh negatif.

## Goals / Non-Goals

**Goals:**

- Selisih yang dijelaskan oleh struk tidak lagi dianggap salah baca.
- Pengaman terhadap salah baca total tetap sekuat sekarang.

**Non-Goals:**

- Tool agen baru. Parameter `baca_struk` tidak berubah; hanya hasilnya bertambah.
- Kolom atau migrasi database.

## Decisions

**1. Dua field baru di hasil bacaan: `diskon` dan `biaya_lain`.**
Keduanya integer rupiah ≥ 0 dengan nilai bawaan 0. Potongan ditulis positif, dan beberapa potongan dijumlahkan. Bila model tidak mengisinya, perilaku kembali seperti sekarang: hitungan tidak cocok, lalu bertanya.
*Alternatif:* item bernilai negatif. Ditolak karena mengotori riwayat harga, saran tarif, dan ekspor yang membaca `transaction_items`.

**2. Perbaikan total dilakukan di perintah baca, bukan dengan koreksi di server.**
Perintah menyebut bahwa total adalah jumlah yang harus dibayar, bukan SUBTOTAL, TUNAI, BAYAR, atau KEMBALI. Diskon dan biaya hanya diisi bila tertulis di struk dan belum termasuk di subtotal barang; model dilarang mengarangnya agar hitungan cocok.
*Alternatif:* server mengganti total dengan hasil hitungan. Ditolak karena item juga bisa salah baca, dan mengubah angka uang tanpa bertanya melanggar P2.

**3. `totalCocok` menerima potongan dan biaya sebagai argumen.**
Rumusnya `Σ subtotal − diskon + biaya_lain`, dengan toleransi Rp1 seperti sekarang. Fungsi tetap murni dan `putuskan()` tidak diubah.

**4. Rincian ditampilkan lewat langkah agen yang sudah ada.**
Tidak perlu komponen UI baru. Nilai lengkapnya tetap tersimpan di `receipts.hasil_ekstraksi`.

**5. Uji ulang memakai struk lama dan struk baru.**
Tiga puluh struk lama membuktikan tidak ada kemunduran. Sepuluh struk baru dengan kombinasi diskon, ongkir, tunai, dan pajak dibuat sebelum uji, supaya perbaikan tidak hanya cocok untuk struk yang sudah dikenal. Hasil lama disimpan, tidak ditimpa.

## Risks / Trade-offs

- [Model mengarang diskon agar hitungan cocok, sehingga salah baca lolos] → Larangan di perintah, rincian terlihat di Langkah Asisten, dan uji ulang mencatat bacaan salah yang tidak ditandai. Bila ada satu saja, perubahan tidak dirilis.
- [Ongkir terhitung dua kali, sebagai item dan biaya] → Hitungan tidak cocok, sehingga asisten bertanya. Aman, tetapi tetap mengganggu.
- [Pajak yang sudah termasuk harga dibaca sebagai biaya] → Perintah menyebut pengecualiannya, dan satu struk uji mencakup kasus ini.
- [Jawaban Gemini bervariasi antar-pemanggilan] → Hasil dilaporkan apa adanya sebagai satu kali uji, tanpa mengulang struk yang salah.
- [Uji ulang memakai kuota Gemini dan menambah data di aplikasi] → Dijalankan satu per satu, dan hanya setelah disetujui pengguna.

## Migration Plan

Tidak ada migrasi. Kembali ke versi lama cukup dengan membatalkan commit; hasil bacaan yang memuat field baru tetap bisa disimpan karena kolomnya JSON.
