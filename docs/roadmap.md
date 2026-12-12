# Roadmap Change ServisMate

Daftar change OpenSpec yang direncanakan, berurutan. Setiap baris menjadi satu change:

```
/openspec-propose <nama-change>
```

Kode KF mengacu ke proposal teknis V4 §2.1. Prioritas mengikuti proposal §7.
`openspec/specs/` masih kosong karena belum ada fitur yang dibangun. Spec terisi otomatis setiap kali sebuah change di-archive.

| # | Nama change | KF | Prioritas | Minggu | Agent utama | Status |
|---|---|---|---|---|---|---|
| 1 | `setup-fondasi-proyek` | — | Wajib | 1 | devops-engineer, backend-architect | ⬜ |
| 2 | `tambah-pekerjaan-servis` | KF-06 | Wajib | 2 | backend-architect, frontend-developer | ⬜ |
| 3 | `tambah-catat-cepat` | KF-05 | Wajib | 2 | frontend-developer | ⬜ |
| 4 | `tambah-foto-struk` | KF-01, KF-02, KF-04 | Wajib | 3 | ai-agent-engineer, frontend-developer | ⬜ |
| 5 | `tambah-data-contoh` | KF-03 | Wajib | 3 | backend-architect | ⬜ |
| 6 | `tambah-agen-pencocok-pekerjaan` | KF-07 | Wajib | 4 | ai-agent-engineer | ⬜ |
| 7 | `tambah-agen-belajar` | KF-08 | Wajib | 4 | ai-agent-engineer | ⬜ |
| 8 | `tambah-catat-suara-chat` | KF-15 | Wajib | 4 | ai-agent-engineer, frontend-developer | ⬜ |
| 9 | `tambah-deteksi-struk-ganda` | KF-09 | Nilai plus | 5 | ai-agent-engineer | ⬜ |
| 10 | `tambah-jejak-kerja-agen` | KF-12 | Nilai plus | 5 | frontend-developer | ⬜ |
| 11 | `tambah-peringatan-proaktif` | KF-10 | Nilai plus | 5 | backend-architect, ui-ux-designer | ⬜ |
| 12 | `tambah-asisten-tarif` | KF-16 | Nilai plus | 5 | ai-agent-engineer | ⬜ |
| 13 | `tambah-riwayat-ringkasan` | KF-13 | Nilai plus | 5 | frontend-developer | ⬜ |
| 14 | `tambah-pwa-offline` | KF-14 | Nilai plus | 5 | frontend-developer, devops-engineer | ⬜ |
| 15 | `tambah-nota-tagihan` | KF-11 | Bila sempat | 6 | ai-agent-engineer, frontend-developer | ⬜ |
| 16 | `tambah-perbandingan-harga` | KF-19 | Bila sempat | 6 | ai-agent-engineer | ⬜ |
| 17 | `tambah-stok-sparepart` | KF-20 | Bila sempat | 6 | backend-architect | ⬜ |
| 18 | `tambah-pelacak-garansi` | KF-18 | Bila sempat | 6 | backend-architect | ⬜ |
| 19 | `tambah-laporan-modal` | KF-17 | Bila sempat | 6 | backend-architect | ⬜ |
| 20 | `tambah-ringkasan-mingguan` | KF-21 | Bila sempat | 6 | devops-engineer | ⬜ |

Status: ⬜ belum · 🟨 diusulkan · 🟦 dikerjakan · ✅ di-archive

## Cakupan singkat per change

1. **setup-fondasi-proyek**: Next.js + TS strict + Tailwind, Supabase client (server/client), migrasi tabel inti (`jobs`, `transactions`, `transaction_items`, `receipts`, `categories` + seed 5 kategori bawaan), RLS, `.env.example`, script `lint`/`typecheck`/`test` (Vitest), GitHub Actions CI, layout dengan navigasi seragam, deploy pertama ke Vercel.
2. **tambah-pekerjaan-servis**: CRUD pekerjaan (pelanggan, no. HP, perangkat, kerusakan, tarif jasa, status dikerjakan → selesai → dibayar), perhitungan **untung per pekerjaan** = pemasukan − pengeluaran terkait.
3. **tambah-catat-cepat**: input manual pengeluaran/pemasukan, tombol +5rb…+100rb, kategori dan tempat versi servis elektronik, opsi kaitkan ke pekerjaan.
4. **tambah-foto-struk**: kamera/galeri, kompres di browser, unggah ke Storage, tool `baca_struk` (Structured Output), validasi subtotal vs total, penanda kuning, pesan error "foto buram" vs "server AI sibuk".
5. **tambah-data-contoh**: struk contoh yang pasti berhasil dan tombol "Isi Data Contoh" (pekerjaan + transaksi realistis untuk juri).
6. **tambah-agen-pencocok-pekerjaan**: loop agen dengan tools `cari_pekerjaan_aktif`, `cek_aturan`, `tanya_pengguna`, `simpan_transaksi`; aturan otonomi; kartu pertanyaan agen; tabel `agent_questions`, `agent_steps`.
7. **tambah-agen-belajar**: tabel `category_rules`, simpan jawaban sebagai aturan, pesan "Oke, lain kali …".
8. **tambah-catat-suara-chat**: input suara/teks bebas ("Tadi beli kapasitor 15 ribu buat kulkas Pak Budi") lewat agen yang sama.
9–20: lihat deskripsi KF di proposal teknis.

## Skenario demo (target akhir, ±3 menit)

1. Ucapkan "Tadi beli kapasitor 15 ribu buat kulkas Pak Budi" → tercatat dan dikaitkan ke pekerjaan.
2. Foto struk dari toko baru → agen bertanya untuk pekerjaan mana.
3. Struk kedua dari toko yang sama → tersimpan otomatis.
4. Struk yang sama lagi → agen mendeteksi duplikat.
5. Tandai pekerjaan selesai → agen menyusun nota.
6. Buka beranda → peringatan piutang dan margin tipis.
7. Catat pekerjaan baru → saran tarif minimal.

Change 1–8 sudah cukup untuk langkah demo 1–3. Siapkan video demo cadangan.
