# Uji baca struk sintetis

## Uji pertama: 30 struk, aplikasi online

Dijalankan 31 Desember 2026 pada https://servismate.vercel.app (kode `3b3b3db`) dengan satu akun tamu.
Semua struk fiktif dan dibuat dengan komputer: 10 cetak jelas, 10 cetak sulit, 10 huruf bergaya tulisan tangan.

- `gambar/` dan `kunci.json`: struk dan kunci jawaban, dibuat sebelum pengujian.
- `hasil.json`: bacaan mentah dan penilaiannya. Total benar 29/30; tanggal, toko, dan barang 30/30 (baris diskon/ongkir tidak dihitung sebagai barang).
- Struk 16 salah: uang tunai Rp150.000 dibaca sebagai total Rp113.000, dan ditandai karena tidak cocok dengan jumlah barang.
- Permintaan yang gagal karena Gemini sibuk dikirim ulang; struk yang salah dibaca tidak.

## Uji kedua: setelah perbaikan total dan diskon

31 Desember 2026, dengan `UJI_LOKAL=1`: pembaca struk dari kode branch `fix/perbaiki-baca-total-dan-diskon` dipanggil langsung dari komputer. Struk 31–42 dibuat beserta kuncinya sebelum dibaca.

| Putaran | Struk | Total benar | Diskon & biaya benar | Ditandai |
|---|---|---|---|---|
| `hasil-2.json` | 40 | 40 | 39 | 1 (struk 36) |
| `hasil-3.json` | 42 | 42 | 42 | 0 |

- Struk 16 kini benar, dan enam struk lama berdiskon tidak lagi ditandai.
- Pada putaran `hasil-2.json`, "Anda hemat" di struk 36 terbaca sebagai diskon. Totalnya benar. Perintah baca lalu diperjelas, dan struk 41–42 ditambahkan sebagai kasus baru sebelum putaran `hasil-3.json`.
- Perbaikan disusun dari kesalahan pada struk 1–36, jadi angka ini bukan ukuran akurasi untuk foto struk asli.
- Permintaan yang gagal karena Gemini sibuk dikirim ulang; struk yang sudah terbaca tidak dibaca ulang dalam putaran yang sama.

## Menjalankan

`npx vitest run --reporter=verbose --config docs/uji-struk/vitest.config.mts`, dengan `UJI_HASIL` berisi nama berkas hasil yang baru.

- `UJI_LOKAL=1`: isi `GEMINI_API_KEY` di `.env.local`. Hanya menguji pembacaan dan tidak membuat data di database.
- Aplikasi online: isi `UJI_SESI` dengan lokasi berkas sesi di luar repo, dan `UJI_APP` bila alamatnya bukan aplikasi utama. Cara ini membuat data di database.
- `UJI_TIRUAN=1`: memeriksa skrip penilaian tanpa Gemini.
