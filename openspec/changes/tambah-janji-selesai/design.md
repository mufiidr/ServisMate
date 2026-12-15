# Design

## Context

- `jobs` punya `tanggal_masuk` dan `tanggal_selesai`. `tanggal_selesai` diisi saat status menjadi `selesai` (Siap Diambil).
- `hitungPeringatan` (`lib/domain/pekerjaan.ts`) adalah fungsi murni dengan `hariIni` sebagai argumen, sehingga mudah diuji. Jenis peringatan saat ini: `piutang | margin | tren`.
- `lib/domain/pesan-pelanggan.ts` sudah punya `nomorWa`, `urlWa`, `teksNota`, dan `teksTandaTerima`, beserta test.
- Peringatan piutang sudah muncul untuk Siap Diambil ≥ 3 hari.

## Goals / Non-Goals

**Goals:**
- Semua logika tanggal dan teks berada di fungsi murni yang diuji unit.
- Satu kolom baru saja.

**Non-Goals:**
- Tidak ada Vercel Cron atau notifikasi baru.
- Tidak mengubah peringatan piutang.

## Decisions

### 1. Kolom `jobs.janji_selesai date`
Migrasi `20261219000000_janji_selesai.sql`:
```sql
alter table public.jobs add column if not exists janji_selesai date;
alter table public.jobs add constraint jobs_janji_setelah_masuk
  check (janji_selesai is null or janji_selesai >= tanggal_masuk);
```
Validasi Zod di `FormPekerjaan`/`FormUbahPekerjaan`: tanggal ISO opsional (`""` → null), dengan pesan "Janji selesai tidak boleh sebelum tanggal masuk" (form baru membandingkan dengan hari ini). RLS `jobs` yang ada tetap berlaku.

### 2. Peringatan baru di `hitungPeringatan`
- `janji`: status ∈ `diterima | dikerjakan | menunggu_sparepart` dan `janji_selesai < hariIni`. Pesan: "`namaPekerjaan` lewat janji N hari (janji `tanggalId`)."
- `belum_diambil`: status `selesai` dan `selisihHari(tanggal_selesai, hariIni) >= 30`. Pesan: "`perangkat` `pelanggan` belum diambil N hari.". Objek peringatan membawa `jobId` agar beranda bisa membuat tombol WA.
- Peringatan piutang tetap tampil bersama `belum_diambil`. Keduanya membawa informasi berbeda (uang vs barang), dan urutan tampilan menaruh `belum_diambil` tepat setelah piutang pekerjaan yang sama.
- Tipe `Pekerjaan` mendapat `janji_selesai: string | null` dan `no_hp: string | null`.

### 3. `teksPengingatAmbil`
Fungsi murni di `lib/domain/pesan-pelanggan.ts`. Inputnya pelanggan, perangkat, `tanggal_selesai`, dan `belumDibayar` (angka). Baris nominal dihilangkan bila 0. Bila change `tambah-pembayaran-bertahap` sudah diterapkan, `belumDibayar` = `sisaTagihan`. Bila belum, = `totalTagihan` untuk status `selesai`. Tombol beranda memakai `urlWa(no_hp, teks)`.

Contoh pesan:
```
Halo Pak Budi, Kulkas Anda sudah selesai sejak 15 Nov 2026 dan bisa diambil kapan saja.
Tagihan yang belum dibayar: Rp300.000.
Terima kasih.
```
Sapaan memakai nama pelanggan apa adanya. Template tidak menebak "Pak/Bu".

### 4. Tanda terima
`DataTandaTerima` mendapat `janjiSelesai`. `teksTandaTerima` menambah "Perkiraan selesai: …" setelah baris perangkat bila terisi.

## Risks / Trade-offs

- [Batas 30 hari tidak cocok untuk semua bengkel] → Konstanta `BATAS_BELUM_DIAMBIL_HARI = 30` di domain. Pengaturan per pengguna ditunda.
- [Peringatan beranda terlalu banyak] → Peringatan janji hanya untuk status aktif sebelum Siap Diambil, dan belum diambil hanya ≥ 30 hari.
- [Zona waktu] → `hariIni()` yang sudah ada (WIB) dipakai untuk semua perbandingan.

## Migration Plan

1. Jalankan migrasi. Pekerjaan lama tidak punya janji, sehingga tidak ada peringatan janji.
2. Pekerjaan lama yang Siap Diambil ≥ 30 hari langsung mendapat peringatan barang belum diambil. Ini memang diinginkan.
3. Rollback: kembalikan kode, kolom boleh tetap ada.
