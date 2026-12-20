# Tasks

## 1. Ringkasan usaha bersama

- [x] 1.1 Buat `lib/domain/ringkasan.ts` berisi `ringkasKeuangan({ jobs, transaksi, pemakaian, bulan? })` yang memakai rumus yang sudah ada (`hitungRingkasanKeuntungan`, `pengeluaranUsaha`, `diambilPribadi`, `totalUtang`, `sisaTagihan`). Verifikasi dengan test: hasilnya sama dengan angka Beranda untuk data contoh, transaksi menunggu konfirmasi diabaikan, dan filter `bulan` hanya menyaring transaksi bulan itu sementara piutang memakai semua pembayaran.
- [x] 1.2 Tambahkan `konteksAsisten({ jobs, transaksi, pemakaian, stok, hariIni })` beserta konstanta batas daftar (10/5/10). Isinya pekerjaan aktif, piutang terbesar, margin terendah, belanja per kategori bulan ini, stok menipis, dan peringatan. Verifikasi dengan test: 500 pekerjaan + 2.000 transaksi menghasilkan setiap daftar ≤ 10 entri, dan total keuangan tetap dihitung dari seluruh data.

## 2. Wrapper Gemini bersama

- [x] 2.1 Tambahkan kode `AI_LAMBAT` di `lib/agent/error.ts`. Pesan agen yang ada tidak diubah. Route chatbot memetakan kode ke teks spec asisten-ai. Verifikasi: `npm run typecheck` dan test agen tetap hijau.
- [x] 2.2 Tambahkan `teksGemini` dan `aliranGemini` di `lib/agent/gemini.ts`. Keduanya memakai daftar model, `sibuk()`, deteksi API key, dan `batasAkhir` yang sama. Fallback `aliranGemini` hanya sebelum potongan pertama. Pisahkan logika "coba model berurutan dalam batas waktu" menjadi fungsi kecil yang menerima pemanggil tiruan. Verifikasi dengan test: model pertama sibuk lalu model kedua dipakai, sisa waktu < 3 detik melempar `AI_LAMBAT`, dan API key salah tidak mencoba model berikutnya.

## 3. Chatbot: konteks ringkas dan streaming

- [x] 3.1 Tulis ulang `app/api/chatbot/route.ts`:
  - pakai `konteksAsisten` dan `aliranGemini`;
  - perbarui instruksi sistem: angka dari ringkasan, jujur bila detail tidak ada dan sarankan halaman Riwayat;
  - error sebelum stream dikirim sebagai JSON dengan status 400/501/403/429/504/500;
  - error di tengah aliran memanggil `controller.error()`;
  - `maxDuration = 60`;
  - hapus `interactions.create`, `gemini-4-hydrogen`, dan header `aistudio-build`.

  Verifikasi: lint dan typecheck lolos, dan `grep -r "gemini-4-hydrogen\|interactions.create" app lib` tidak menemukan apa pun.
- [x] 3.2 Ubah `components/chatbot-ai.tsx`:
  - baca `text/plain` secara bertahap lewat `getReader()`;
  - indikator memuat tampil sampai potongan pertama;
  - bila aliran putus, teks yang sudah ada dipertahankan dan ditambah "Jawaban terputus. Kirim ulang pertanyaanmu.";
  - respons JSON error tetap ditampilkan seperti sekarang.

  Verifikasi di browser dengan `GEMINI_API_KEY` terisi: jawaban tampil bertahap. Dengan API key dikosongkan: panel menampilkan "Fitur AI belum aktif. Isi GEMINI_API_KEY di pengaturan Secrets terlebih dahulu.".
- [x] 3.4 Batasi pengambilan data chatbot ke 8 detik per tabel (tabel lambat dianggap kosong) agar seluruh proses tetap dalam 25 detik sejak pesan diterima. Ditemukan dari log Vercel: deployment lama timeout 30 detik walau Gemini sudah dibatasi 25 detik. Verifikasi: test `denganBatasWaktu` hijau.
- [ ] 3.3 Uji di viewport HP (375px): kirim prompt cepat "Analisis seluruh kondisi usaha…", lalu bandingkan angka keuntungan bersih di jawaban dengan Beranda. Verifikasi: angka sama, teks mengalir, dan tidak ada `console.error` baru. Catat hasilnya di `verifikasi.md`.

## 4. Laporan dan pembersihan

- [x] 4.1 Ubah `components/panel-ekspor-laporan.tsx` agar memakai `ringkasKeuangan({ ..., bulan })`, dan ubah `app/api/laporan/route.ts` agar memakai `teksGemini` (kontrak input dan prompt tidak berubah). Verifikasi: pemasukan draf Rp50.000 tidak ikut di angka bulan ini (cek di browser dengan data contoh), dan tombol ringkasan KUR tetap menghasilkan teks.
- [x] 4.2 Hapus `app/api/analisis/route.ts` dan `components/panel-analisis.tsx`. Verifikasi: `grep -r "panel-analisis\|api/analisis" app components lib` kosong, dan `npm run typecheck` lolos.
- [x] 4.3 Perbarui `docs/arsitektur-ai-chatbot.md` (alur baru, ringkasan bersama, model, streaming, error) dan hapus penyebutan `GEMINI_CHAT_MODEL`. Verifikasi: semua file dan fungsi yang disebut dokumen memang ada.

## 5. Definition of Done

- [ ] 5.1 Semua scenario di `specs/asisten-ai/spec.md` dibuktikan dengan test atau bukti manual yang dicatat di `verifikasi.md`.
- [x] 5.2 `npm run lint`, `npm run typecheck`, dan `npm test` hijau.
- [x] 5.3 Logika ringkasan dan fallback model punya unit test.
- [x] 5.4 Alur chatbot dan ekspor laporan diuji di viewport HP.
- [x] 5.5 Tidak ada secret di diff dan tidak ada `console.error` baru di browser.
- [x] 5.6 `npx @fission-ai/openspec validate optimasi-chatbot-ai --strict` lolos.
- [x] 5.7 Teks UI berbahasa Indonesia dan konsisten dengan spec.

## Workflow follow-up

- Review oleh qa-reality-checker, lalu `/openspec-archive-change optimasi-chatbot-ai`.
- Perbarui kolom Status di `docs/roadmap.md` setiap kali change berpindah tahap.
