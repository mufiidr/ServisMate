# Uji baca 30 struk sintetis

Dijalankan 31 Desember 2026 pada https://servismate.vercel.app (kode `3b3b3db`) dengan satu akun tamu.
Semua struk fiktif dan dibuat dengan komputer: 10 cetak jelas, 10 cetak sulit, 10 huruf bergaya tulisan tangan.

- `gambar/` dan `kunci.json`: struk dan kunci jawaban, dibuat sebelum pengujian.
- `hasil.json`: bacaan mentah dan penilaiannya. Total benar 29/30; tanggal, toko, dan barang 30/30 (baris diskon/ongkir tidak dihitung sebagai barang).
- Struk 16 salah: uang tunai Rp150.000 dibaca sebagai total Rp113.000, dan ditandai karena tidak cocok dengan jumlah barang.
- Permintaan yang gagal karena Gemini sibuk dikirim ulang; struk yang salah dibaca tidak.

## Uji kedua (belum dijalankan)

Struk 31–40 ditambahkan untuk change `perbaiki-baca-total-dan-diskon`: diskon, voucher, ongkir, pajak, dan uang tunai. Kunci jawabannya dibuat sebelum pengujian.

Menjalankan: isi `UJI_SESI` dengan lokasi berkas sesi di luar repo, dan `UJI_APP` bila alamatnya bukan aplikasi utama, lalu
`npx vitest run --reporter=verbose --config docs/uji-struk/vitest.config.mts`. Hasilnya masuk ke `hasil-2.json`; `hasil.json` tidak ditimpa. Uji ini memakai kuota Gemini dan membuat data di database aplikasi online.
