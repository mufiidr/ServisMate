# Proposal

## Why

Asisten AI (chatbot) kadang gagal dengan **HTTP 504**. Ada tiga penyebab:

- Setiap pesan mengirim seluruh data usaha mentah ke Gemini, sehingga prompt makin besar seiring data bertambah.
- Panggilan pertama selalu ke model yang belum terverifikasi lewat Interactions API.
- Jawaban baru dikirim setelah selesai seluruhnya.

Demo lomba bergantung pada fitur ini. Kegagalannya juga makin sering seiring data bertambah, jadi perlu diperbaiki sekarang, sebelum data contoh dan data pengguna membesar.

## What Changes

- **Konteks ringkas.** Chatbot mengirim ke Gemini ringkasan angka yang sudah dihitung server ditambah daftar terbatas, bukan seluruh pekerjaan dan 80 transaksi mentah. Daftar terbatasnya:
  - pekerjaan aktif;
  - piutang terbesar;
  - margin terendah;
  - belanja per kategori bulan ini;
  - stok menipis.
- **Satu ringkasan usaha bersama.** Satu fungsi domain menghitung ringkasan usaha yang dipakai chatbot dan ekspor laporan, sehingga angka di chatbot, Beranda, dan laporan selalu sama. Ekspor laporan sudah mengabaikan transaksi yang menunggu konfirmasi; perilaku itu dipertahankan lewat fungsi bersama, bukan lewat perhitungan sendiri.
- **Satu jalur pemanggilan Gemini.** Chatbot dan laporan memakai wrapper Gemini yang sama dengan agen, dengan satu daftar model cadangan dan satu deteksi error.
  - **BREAKING (konfigurasi):** jalur Interactions API dan model bawaan `gemini-4-hydrogen` dihapus, begitu juga variabel `GEMINI_CHAT_MODEL`.
- **Jawaban mengalir (streaming).** Teks jawaban tampil bertahap di panel chat sejak potongan pertama tiba, sehingga pengguna tidak menunggu layar kosong.
- **Hapus kode mati.** Route `/api/analisis` dan komponen `panel-analisis` tidak lagi dipanggil dari halaman mana pun sejak analisis dipindah ke chatbot, jadi keduanya dihapus.

## Capabilities

### New Capabilities

- `asisten-ai`: Asisten AI untuk tanya-jawab tentang kondisi usaha. Mencakup sumber angka, batas konteks yang dikirim ke AI, jawaban bertahap, batas waktu, dan pesan error. Saat ini perilaku chatbot belum punya spec.

### Modified Capabilities

(tidak ada. Belum ada spec utama di `openspec/specs/`, dan perilaku Beranda serta agen pencatat tidak berubah.)

## Kode fitur dan prioritas

- **KF:** proposal teknis V4 tidak punya kode KF khusus untuk chatbot (fitur ini ditambahkan tim kemudian). Change ini mendukung:
  - KF-13: ringkasan dan riwayat usaha;
  - KF-17: laporan modal / KUR, lewat ringkasan bersama.
- **Prioritas:** Nilai plus. Chatbot bukan alur inti agen pencatat, tetapi ditampilkan saat demo dan saat ini sering gagal.

## Aturan otonomi

Chatbot hanya membaca data dan tidak pernah menyimpan atau mengubah transaksi, jadi aturan otonomi Yakin/Ragu/Berisiko tidak berlaku di sini. Agen pencatat (`/api/agen`) tetap menjadi satu-satunya jalur AI yang mencatat transaksi. Perilakunya tidak berubah, kecuali memakai fungsi pemanggilan Gemini yang sama.

## Out of scope

- Tools baca-saja (function calling) untuk chatbot, seperti `cari_pekerjaan` dan `cari_transaksi`. Ini bisa jadi change berikutnya.
- Jawaban instan tanpa AI untuk prompt cepat.
- Jatah waktu bersama di loop agen pencatat.
- Logging durasi/model, rate limit per pengguna.
- Menyimpan riwayat percakapan di server.
- Mengubah isi prompt laporan KUR, atau rumus untung/piutang itu sendiri.

## Impact

- **Kode:**
  - `app/api/chatbot/route.ts`: ditulis ulang menjadi konteks ringkas dan streaming;
  - `components/chatbot-ai.tsx`: membaca stream;
  - `lib/agent/gemini.ts`: fungsi teks dan stream bersama;
  - `lib/domain/`: fungsi ringkasan usaha baru beserta test;
  - `app/api/laporan/route.ts` dan `components/panel-ekspor-laporan.tsx`: memakai wrapper dan ringkasan bersama;
  - `app/api/analisis/route.ts` dan `components/panel-analisis.tsx`: dihapus.
- **Konfigurasi:** `GEMINI_CHAT_MODEL` tidak dipakai lagi. `GEMINI_MODEL` dan `GEMINI_FALLBACK_MODEL` tetap dipakai.
- **Dependensi:** tidak ada yang baru.
- **Dokumen:** `docs/arsitektur-ai-chatbot.md` diperbarui.
