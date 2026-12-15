# Proposal

## Why

Dua masalah klasik bengkel servis belum tertangani di ServisMate:

1. **Janji selesai terlewat.** Teknisi menjanjikan "Kamis sudah jadi", tetapi tidak ada catatan, sehingga pelanggan kecewa dan menagih lewat WhatsApp.
2. **Barang tidak diambil.** Perangkat yang sudah selesai dibiarkan berminggu-minggu. Rak penuh, dan modal sparepart serta jasa tertahan tanpa kepastian dibayar.

Keduanya langsung berdampak ke uang teknisi: modal tertahan dan pelanggan yang hilang. Peringatan proaktif adalah contoh nyata agen yang membantu, bukan sekadar mencatat. Change `perkuat-alur-servis-teknisi` sudah mencatat "pengingat barang yang belum diambil" sebagai out of scope.

## What Changes

- **Janji selesai:** form pekerjaan baru dan form ubah punya isian tanggal "Janji selesai" (opsional). Detail dan daftar pekerjaan menampilkan "Janji 18 Des 2026".
- **Peringatan lewat janji:** beranda memperingatkan pekerjaan yang belum Siap Diambil tetapi janji selesainya sudah lewat.
- **Peringatan barang belum diambil:** beranda memperingatkan pekerjaan Siap Diambil yang sudah ≥ 30 hari sejak selesai, dengan tombol "Ingatkan via WA".
- **Pesan pengingat pengambilan:** tombol membuka WhatsApp berisi pesan sopan untuk mengambil barang beserta sisa tagihan. Teknisi sendiri yang menekan kirim (P2).
- **Tanda terima memuat perkiraan selesai** bila janji selesai diisi.

KF yang dicakup: perluasan peringatan proaktif beranda dan KF-11 (pesan ke pelanggan). Belum ada kode KF khusus di proposal teknis V4.

Prioritas: **Nilai plus**. Usulan nomor urut di `docs/roadmap.md`: 11d.

### Out of scope

- Notifikasi push atau pengingat terjadwal ke HP teknisi. Peringatan hanya muncul di beranda.
- Pengiriman pesan otomatis ke pelanggan. Pesan selalu dikirim manual oleh teknisi.
- Kebijakan barang tidak diambil (denda penyimpanan, barang dianggap hangus).
- Agen yang menyarankan janji selesai dari jenis kerusakan.

### Aturan otonomi

Agen tidak berubah. Pesan pengingat disusun oleh template, bukan agen, dan hanya terkirim bila teknisi menekan kirim di WhatsApp. Ini sesuai P2: agen tidak boleh mengirim pesan ke pelanggan tanpa persetujuan eksplisit.

## Capabilities

### New Capabilities

Tidak ada.

### Modified Capabilities

- `pekerjaan-servis`: isian janji selesai (ADDED requirement).
- `beranda-peringatan`: peringatan lewat janji dan barang belum diambil (ADDED requirement).
- `nota-pelanggan`: pesan pengingat pengambilan lewat WhatsApp (ADDED requirement).
- `tanda-terima-servis`: perkiraan selesai di tanda terima (ADDED requirement).

> Prasyarat: capability di atas masih berupa delta di `bangun-mvp-servismate` dan `perkuat-alur-servis-teknisi`. Delta change ini hanya ADDED, tetapi sebaiknya di-archive setelah kedua change itu.

## Impact

- **Database:** migrasi baru: kolom `jobs.janji_selesai date` (nullable).
- **Domain:** `hitungPeringatan` (`lib/domain/pekerjaan.ts`) mendapat jenis `janji` dan `belum_diambil`. `lib/domain/pesan-pelanggan.ts` mendapat `teksPengingatAmbil`, dan `teksTandaTerima` memuat perkiraan selesai.
- **Validasi:** `lib/domain/form-pekerjaan.ts` (tanggal ISO opsional).
- **UI:** `app/pekerjaan/baru/page.tsx`, `components/aksi-pekerjaan.tsx`, `app/pekerjaan/[id]/page.tsx`, `app/pekerjaan/page.tsx`, `app/page.tsx` (peringatan dengan tombol WA).
- **Data contoh:** `lib/contoh.ts`, `lib/supabase/mock.ts`.
- **Dependensi baru:** tidak ada.
