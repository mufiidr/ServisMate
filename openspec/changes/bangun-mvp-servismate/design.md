# Design

## Context

Repo masih kosong, jadi alasan perubahan ada di proposal.md. Stack sudah dikunci oleh constitution §3. Next.js 16.5 memakai `cacheComponents` dan `proxy.ts` (pengganti middleware), sehingga setiap pembacaan cookie/data per pengguna harus berada di dalam `<Suspense>`.

## Goals / Non-Goals

**Goals:**
- MVP berjalan sepenuhnya di lokal: `supabase start` + `npm run dev`.
- Aturan otonomi dan logika uang berupa fungsi murni yang punya unit test.

**Non-Goals:**
- Deploy Vercel, Supabase cloud, sinkronisasi offline IndexedDB, dan model cadangan Groq.

## Decisions

1. **Sesi anonim Supabase**, bukan login email. Tidak ada layar login sehingga demo lebih cepat, tetapi RLS `auth.uid()` tetap berlaku. `proxy.ts` menyegarkan sesi, dan jika belum ada user, memanggil `signInAnonymously()`. *Alternatif:* tanpa auth dengan satu user hardcode, ditolak karena melanggar §4 RLS.
2. **Skema** (`supabase/migrations/20261212000000_mvp.sql`). Tabelnya `jobs`, `transactions`, `transaction_items`, `receipts`, `category_rules`, `agent_questions`, dan `agent_steps`. Setiap tabel punya `user_id uuid default auth.uid()` + RLS `user_id = auth.uid()`. Uang memakai `bigint`. Kategori disimpan sebagai `text` dengan daftar tetap di kode, karena tabel `categories` belum diperlukan tanpa fitur kelola kategori. Bucket Storage `struk` bersifat privat, dengan policy folder `<uid>/`.
   - `transactions.status`: `ok` | `perlu_dicek`. `transactions.menunggu_konfirmasi boolean` menandai transaksi yang masih punya pertanyaan terbuka; transaksi ini tidak dihitung di untung atau peringatan.
3. **Untung = tarif_jasa − Σ pengeluaran terkait.** Pemasukan "Dibayar" dicatat sebagai transaksi `masuk` untuk arus kas, tetapi tidak ikut rumus untung (supaya tidak terhitung ganda).
4. **Loop agen** (`lib/agent/`, server-only) memakai `@google/genai` `models.generateContent` dengan `functionDeclarations`. Model diambil dari `GEMINI_MODEL` (default `gemini-3.5-flash-lite`, cadangan `gemini-3.5-flash`; kuota gratis per model terpisah), dengan maksimal 8 putaran. `baca_struk` adalah panggilan Gemini terpisah dengan `responseJsonSchema` + validasi Zod. Gambar diunduh server dari Storage lalu dikirim sebagai `inlineData`.
5. **Otonomi di server** (`lib/domain/otonomi.ts`). `simpan_transaksi` dan `tanya_pengguna` memakai handler yang sama. Server menghitung `putuskan({sumber, aturanAda, jumlahKandidat, confidence, adaItemRagu, totalCocok, duplikat, total})` → `yakin | ragu | berisiko`. Selain `yakin`, transaksi disimpan dengan `menunggu_konfirmasi=true` + baris `agent_questions`. Ambang: confidence < 0.75 dianggap ragu, dan total ≥ Rp1.000.000 dianggap berisiko.
6. **Error.** `AgenError` memiliki kode `AI_BELUM_AKTIF`, `AI_SIBUK` (429/503/UNAVAILABLE setelah 1 retry), `FOTO_TIDAK_TERBACA`, dan `VALIDASI`. Pesan UI mengikuti spec `pencatatan-transaksi`.
7. **Foto.** Gambar dikompres di browser dengan `createImageBitmap` + canvas → JPEG 0.8, lalu diunggah langsung ke Storage dengan sesi pengguna. API hanya menerima path. Struk contoh berupa SVG di `public/contoh/` yang dirender ke canvas lewat pipeline yang sama.
8. **Suara.** Memakai `webkitSpeechRecognition` bawaan browser (`lang=id-ID`) untuk mengubah suara jadi teks, tanpa dependensi atau unggah audio.
9. **PWA.** `app/manifest.ts`, ikon SVG, dan `public/sw.js` yang menyimpan `/offline` di cache dan menyajikannya saat navigasi gagal. Tanpa library PWA.

## Risks / Trade-offs

- [Cookie hilang berarti data anonim tidak bisa diakses lagi] → Dapat diterima untuk demo. Tautkan ke email di change berikutnya.
- [Nama model Gemini berubah] → Model diatur lewat env `GEMINI_MODEL`.
- [Model tidak memanggil tool simpan] → Loop berhenti dengan pesan "Agen belum bisa menyimpan; coba Catat Cepat." Jejak tetap dicatat di log server.
- [Supabase lokal butuh Docker ±2 GB] → Layanan yang tidak dipakai (realtime, edge, analytics, smtp) dimatikan di `config.jsonc`.
