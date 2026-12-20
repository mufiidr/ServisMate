# Design

## Context

Arsitektur saat ini dijelaskan di `docs/arsitektur-ai-chatbot.md`. Hal yang membentuk rancangan ini:

- **Konteks chatbot.** `app/api/chatbot/route.ts` mengambil 7 sumber data, lalu menempelkan **semua** pekerjaan, 80 transaksi beserta item, dan semua stok sebagai JSON di instruksi sistem.
- **Panggilan Gemini chatbot.** Route mencoba `ai.interactions.create("gemini-4-hydrogen")` lebih dulu, lalu 3 model cadangan berurutan. Total waktu dibatasi 25 detik (`JATAH_MS`), dengan `maxDuration` 30.
- **Wrapper agen.** `lib/agent/gemini.ts` (`buatGemini`) sudah punya daftar model dari env (`GEMINI_MODEL` → `GEMINI_FALLBACK_MODEL`), deteksi `sibuk()`, dan deteksi API key salah. Wrapper ini dipakai agen, tetapi tidak dipakai chatbot, analisis, atau laporan.
- **Rumus.** Semua rumus ada di `lib/domain/` (`hitungRingkasanKeuntungan`, `sisaTagihan`, `untungPekerjaan`, `pengeluaranUsaha`, `diambilPribadi`, `totalUtang`, `hitungPeringatan`). Fungsi-fungsi ini murni, jadi aman dipakai di server maupun klien.
- **Ekspor laporan.** `components/panel-ekspor-laporan.tsx` menghitung angka laporan sendiri di klien (sudah menyaring `menunggu_konfirmasi`, tetapi dengan rumus salinan). Angkanya lalu dikirim ke `/api/laporan`, yang hanya menyusun teks.
- **Analisis.** `components/panel-analisis.tsx` dan `/api/analisis` tidak di-import halaman mana pun (sudah dipindah ke chatbot oleh tim).
- **Platform.** Vercel memutus fungsi yang melewati `maxDuration`. Route `/api/agen` sudah memakai `maxDuration = 60`, jadi nilai 60 terbukti diterima plan yang dipakai.

## Goals / Non-Goals

**Goals:**
- Prompt chatbot berukuran tetap kecil, tidak tumbuh seiring jumlah data.
- Satu sumber angka ringkasan untuk chatbot dan ekspor laporan.
- Satu fungsi pemanggilan Gemini (daftar model, fallback, error) untuk agen, chatbot, dan laporan.
- Kata pertama jawaban chatbot tampil dalam beberapa detik.

**Non-Goals:**
- Mengubah loop agen pencatat, tools-nya, atau batas waktunya.
- Mengubah rumus domain yang sudah ada.
- Menyimpan riwayat chat di server.
- Menambah dependensi.

## Decisions

### 1. Fungsi ringkasan di `lib/domain/ringkasan.ts`

Ada dua fungsi murni yang dibangun di atas rumus yang sudah ada.

**`ringkasKeuangan({ jobs, transaksi, pemakaian, bulan? })`** mengembalikan `{ pemasukan, pengeluaranUsaha, labaKas, diambilPribadi, utangKeToko, piutang, untungPekerjaan }`.
- Bila `bulan` (`YYYY-MM`) diisi, transaksi disaring ke bulan itu dulu.
- Piutang tetap dihitung dari semua pembayaran, karena sisa tagihan bergantung pada seluruh DP dan cicilan.
- Semua angka mengabaikan transaksi `menunggu_konfirmasi`, seperti rumus Beranda.

**`konteksAsisten({ jobs, transaksi, pemakaian, stok, hariIni })`** mengembalikan:
- `keuangan` dari `ringkasKeuangan`;
- `jumlahPekerjaan`;
- `pekerjaanAktif`, maksimal 10: status aktif, urut tanggal masuk terlama;
- `piutangTerbesar`, maksimal 5;
- `marginTerendah`, maksimal 5: hanya pekerjaan yang punya pengeluaran;
- `belanjaPerKategoriBulanIni`: map kategori → total;
- `stokMenipis`, maksimal 10: `qty_sisa ≤ 2`;
- `peringatan`, maksimal 10 teks dari `hitungPeringatan`;
- `pertanyaanAgenMenunggu`: jumlah saja.

Setiap entri pekerjaan hanya membawa pelanggan, perangkat, kerusakan, status, tagihan, sisa, dan untung.

Batas jumlah ditaruh sebagai konstanta di file yang sama. Batasnya statis. Kalau teknisi butuh detail di luar daftar, jalurnya adalah tools baca-saja di change berikutnya.

*Alternatif:*
- Memotong JSON lama dengan `slice` saja. Ditolak: angka total tetap harus dihitung, dan daftar "terpenting" lebih berguna daripada "terbaru".
- Ringkasan dibuat AI. Ditolak: AI tidak boleh menghitung, dan cara ini menambah satu panggilan lagi.

### 2. Wrapper Gemini bersama di `lib/agent/gemini.ts`

`buatGemini()` tetap mengembalikan `Llm` untuk agen. Wrapper ditambah dua ekspor yang memakai daftar model, `sibuk()`, dan deteksi API key yang sama:

- `teksGemini({ system, contents, batasAkhir })`: mengembalikan `Promise<string>`. Dipakai laporan.
- `aliranGemini({ system, contents, batasAkhir })`: mengembalikan `Promise<AsyncIterable<string>>`. Dipakai chatbot.

Untuk `aliranGemini`, fallback antar model hanya terjadi **sebelum potongan pertama**. Fungsi membuka `generateContentStream` lalu menunggu potongan pertama.
- Bila gagal karena `sibuk()`, model berikutnya dicoba.
- Setelah potongan pertama tiba, iterator dikembalikan apa adanya. Error sesudahnya diteruskan ke pemanggil.

Batas waktu memakai `batasAkhir` (epoch ms), seperti `JATAH_MS` yang sekarang. Setiap model mendapat `httpOptions.timeout = sisa waktu`. Bila sisa waktu kurang dari 3 detik, model berikutnya dilewati, lalu dilempar `AgenError("AI_LAMBAT")`.

Daftar error di `lib/agent/error.ts` mendapat kode `AI_LAMBAT`. Bila `GEMINI_API_KEY` kosong, dipakai `AI_BELUM_AKTIF`. Bila semua model sibuk, dipakai `AI_SIBUK`.

Pesan `PESAN_ERROR` untuk agen **tidak diubah**, karena teksnya dikunci spec pencatatan-transaksi. Route chatbot memetakan kode ke teks spec asisten-ai:
- `AI_BELUM_AKTIF` → "Fitur AI belum aktif. Isi GEMINI_API_KEY di pengaturan Secrets terlebih dahulu.";
- `AI_SIBUK` → "Kuota AI sedang penuh atau server sibuk. Coba beberapa saat lagi.";
- `AI_LAMBAT` → "Asisten AI sedang lambat merespons. Coba lagi sebentar lagi.".

Totalnya juga dihitung dari `transaksiRingkas()` (semua transaksi, kolom ringan), sumber yang sama dengan Beranda. Bukan lagi dari `transaksi({ batas: 200 })`.

Header `User-Agent: aistudio-build`, `interactions.create`, dan `gemini-4-hydrogen` dihapus. Model cadangan ketiga `gemini-2.5-flash` juga dihapus. Daftar model cukup dua dari env, sama dengan agen.

*Alternatif:*
- Mempertahankan Interactions API sebagai jalur utama. Ditolak: model belum terverifikasi, dan jalur ini memakan jatah waktu sebelum fallback sempat berjalan.

### 3. Streaming dengan `ReadableStream` teks biasa

`/api/chatbot` memanggil `aliranGemini`:
- **Sebelum stream dibuka** (validasi, API key, semua model gagal, waktu habis), route membalas JSON `{ error }` dengan status 400 / 501 / 403 / 429 / 504 / 500 seperti sekarang.
- **Setelah potongan pertama**, route membalas `new Response(stream, { headers: { "content-type": "text/plain; charset=utf-8" } })`. Isinya potongan teks langsung, tanpa format SSE, karena klien hanya butuh teks.
- **Error di tengah aliran:** route memanggil `controller.error()`. Respons HTTP terputus, sehingga `reader.read()` di klien gagal. Klien lalu menampilkan teks yang sudah ada ditambah "Jawaban terputus. Kirim ulang pertanyaanmu.".

`maxDuration` chatbot dinaikkan dari 30 ke 60 agar jawaban panjang yang sedang mengalir tidak terpotong platform. Jatah 25 detik tetap berlaku untuk menunggu potongan pertama.

Di klien (`components/chatbot-ai.tsx`):
- Bila `res.ok` dan content-type `text/plain`, buat pesan asisten kosong lalu isi bertahap dengan `res.body.getReader()` + `TextDecoder`.
- Selain itu, baca JSON `error` seperti sekarang.
- Indikator memuat tampil sampai potongan pertama tiba.

*Alternatif:*
- SSE / `text/event-stream`. Ditolak: perlu parser event dan tidak memberi manfaat untuk satu aliran teks.
- Vercel AI SDK. Ditolak: dependensi baru untuk sesuatu yang cukup ditulis dengan sekitar 20 baris kode bawaan web.

### 4. Laporan memakai ringkasan dan wrapper bersama

- `panel-ekspor-laporan.tsx` memakai `ringkasKeuangan({ ..., bulan })` sebagai pengganti perhitungan sendiri.
- `/api/laporan` tetap menerima angka yang sama (kontrak input tidak berubah), tetapi memanggil `teksGemini`.
- Isi prompt KUR tidak diubah.

### 5. Hapus `/api/analisis` dan `panel-analisis`

Keduanya tidak punya pemanggil. Analisis menyeluruh sudah tersedia lewat prompt cepat chatbot. Menghapus lebih murah daripada memindahkannya ke ringkasan bersama.

## Risks / Trade-offs

- **AI tidak lagi melihat detail di luar daftar ringkas**, misalnya transaksi lama tertentu. → Instruksi sistem meminta AI berterus terang bila detail tidak ada di ringkasan dan menyarankan membuka halaman Riwayat. Tools baca-saja dicatat sebagai change lanjutan.
- **Fallback tidak bisa terjadi di tengah aliran.** → Teks parsial dipertahankan dan pengguna diminta kirim ulang (spec "Jawaban yang terputus tetap ditampilkan").
- **Proxy atau service worker PWA bisa menahan stream.** → `public/sw.js` sudah mengabaikan request non-GET, jadi `POST /api/chatbot` tidak dibungkus. Tetap periksa saat uji HP.
- **`GEMINI_CHAT_MODEL` dihapus.** → Siapa pun yang mengisinya di Vercel tidak terdampak (variabel diabaikan). Catat di proposal dan dokumen arsitektur.
- **Refactor laporan bisa menggeser angka tanpa sengaja.** → Panel sudah mengabaikan draf; angka sebelum/sesudah dibandingkan dengan data contoh saat verifikasi.

## Migration Plan

1. Rilis seperti biasa lewat push ke `main`. Tidak ada migrasi Supabase atau RLS, karena data dan skema tidak berubah.
2. Setelah deploy, uji chatbot di HP: jawaban mengalir, dan kartu error tampil saat API key dikosongkan di preview.
3. Rollback: revert commit change ini. Tidak ada data yang perlu dipulihkan.

## Open Questions

- Ambang "stok menipis" (`qty_sisa ≤ 2`) dan batas daftar (10/5) bisa disetel setelah melihat data nyata. Nilainya tidak mengubah spec selama tetap dibatasi.
