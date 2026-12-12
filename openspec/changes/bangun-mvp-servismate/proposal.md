# Proposal

## Why

ServisMate belum punya kode. Tim butuh versi lokal yang bisa didemokan untuk skenario juri (proposal V4 §8.2 langkah 1–4 dan 6), yaitu agen AI yang mencatat struk, mencocokkannya ke pekerjaan servis, bertanya saat ragu, belajar, dan menolak struk ganda. Pengguna meminta aplikasi dibangun sekaligus. Karena itu, change ini menggabungkan roadmap #1–#11 menjadi satu MVP. Ini pengecualian dari aturan "change kecil" di constitution §7 atas permintaan eksplisit pengguna.

## What Changes

- Fondasi proyek: Next.js 16 (App Router) + TypeScript strict + Tailwind 4, Supabase lokal (migrasi + RLS + Storage), Vitest.
- Sesi otomatis per perangkat lewat Supabase anonymous sign-in, tanpa layar login.
- Pekerjaan servis: buat, lihat, ubah status (dikerjakan → selesai → dibayar), dan untung per pekerjaan (KF-06).
- Catat Cepat pengeluaran/pemasukan (KF-05). Foto struk dari kamera/galeri dengan kompresi di browser (KF-01, KF-02).
- Agen Gemini dengan function calling: `baca_struk`, `cari_pekerjaan_aktif`, `cek_aturan`, `cek_duplikat`, `tanya_pengguna`, `simpan_transaksi`, beserta aturan otonomi Yakin/Ragu/Berisiko yang ditegakkan di server (KF-04, KF-07, KF-09).
- Kartu pertanyaan agen, agen belajar dari jawaban (KF-08), dan jejak kerja agen (KF-12).
- Catat lewat chat dan suara (Web Speech API, `id-ID`) (KF-15).
- Riwayat dengan pencarian dan filter Semua / Perlu Dicek / Hari Ini / Bulan Ini (sebagian KF-13).
- Beranda: Pekerjaan aktif, Belum dibayar, peringatan piutang, margin tipis, dan tren biaya (KF-10).
- Struk contoh dan tombol "Isi Data Contoh" (KF-03).
- PWA dasar: manifest, ikon, service worker untuk app shell offline (KF-14).

**Prioritas:** Wajib (#1–#8) + Nilai plus (#9–#11, #13 sebagian, #14 dasar).

**Out of scope:** nota tagihan (KF-11), asisten tarif (KF-16), laporan modal (KF-17), garansi (KF-18), perbandingan harga (KF-19), stok (KF-20), ringkasan mingguan (KF-21), ekspor Excel/CSV, sinkronisasi offline IndexedDB, model cadangan Groq, dan deploy ke Vercel.

## Capabilities

### New Capabilities
- `sesi-dan-navigasi`: sesi anonim per perangkat, navigasi seragam, dan PWA yang bisa dipasang.
- `pekerjaan-servis`: data pekerjaan servis, status, dan untung per pekerjaan.
- `pencatatan-transaksi`: catat cepat, foto struk, validasi total, dan riwayat dengan filter.
- `agen-pencatat`: agen AI yang membaca input, mencocokkan pekerjaan, menerapkan aturan otonomi, bertanya, belajar, mendeteksi duplikat, dan mencatat jejak.
- `beranda-peringatan`: ringkasan beranda dan peringatan proaktif.
- `data-contoh`: struk contoh dan pengisian data contoh untuk demo.

### Modified Capabilities

(tidak ada; `openspec/specs/` masih kosong)

## Impact

- Kode baru: `app/`, `components/`, `lib/`, `supabase/migrations/`, `proxy.ts`, `public/`.
- Dependensi baru (semuanya gratis): `@supabase/supabase-js`, `@supabase/ssr`, `@google/genai`, `zod`, `vitest`, `supabase` (CLI).
- Butuh Docker untuk Supabase lokal, serta `GEMINI_API_KEY` dari Google AI Studio di `.env.local`.
- Aturan otonomi berlaku untuk input foto dan chat: **Yakin** (aturan toko ada atau input chat menyebut pekerjaan, satu pekerjaan cocok, data terbaca jelas) → simpan otomatis. **Ragu** (toko baru, bukan tepat satu kandidat pekerjaan, ada angka buram, atau total tidak cocok) → kartu pertanyaan. **Berisiko** (struk ganda atau nominal ≥ Rp1.000.000) → wajib konfirmasi.
