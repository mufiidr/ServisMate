# Proposal

## Why

Teknisi rumahan seperti Mas Andi memakai satu dompet untuk usaha dan kebutuhan pribadi. Uang usaha sering terpakai untuk makan, bensin pribadi, atau belanja rumah. Saat ini pengeluaran seperti itu tidak punya tempat yang tepat: kalau dicatat sebagai "Operasional", laba usaha terlihat lebih kecil dari kenyataan, dan kalau tidak dicatat, uang di dompet tidak cocok dengan catatan. Teknisi akhirnya tidak tahu berapa sebenarnya hasil usahanya dan berapa yang ia ambil untuk kebutuhan sendiri.

## What Changes

- **Kategori "Ambil Pribadi":** kategori pengeluaran bawaan baru untuk uang usaha yang dipakai untuk keperluan pribadi.
- **Tidak dihitung sebagai biaya usaha:** laporan bulanan, ekspor Excel/CSV, Laporan Modal (KUR), ringkasan mingguan, dan Ringkasan Keuangan AI tidak memasukkan "Ambil Pribadi" ke pengeluaran usaha. Angkanya ditampilkan terpisah sebagai "Diambil pribadi".
- **Tidak bisa dikaitkan ke pekerjaan:** transaksi "Ambil Pribadi" selalu tanpa pekerjaan, sehingga tidak memotong untung pekerjaan.
- **Riwayat menampilkan total "Diambil pribadi bulan ini".**
- **Agen mengenali ucapan pribadi:** kalimat seperti "ambil 50 ribu buat makan" dicatat sebagai "Ambil Pribadi". Untuk input chat/suara dengan nominal di bawah batas berisiko, agen menyimpannya otomatis (Yakin) karena tidak perlu memilih pekerjaan.

KF yang dicakup: perluasan KF-03 Catat Cepat, KF-08 Catat suara/chat (agen), KF-13 Riwayat, dan KF-17 Laporan Modal. Belum ada kode KF khusus untuk prive di proposal teknis V4.

Prioritas: **Nilai plus**. Usulan nomor urut di `docs/roadmap.md`: 11e.

### Out of scope

- Setoran modal pribadi ke usaha (uang pribadi masuk ke kas usaha).
- Batas atau anggaran pengambilan pribadi per bulan.
- Rekening atau dompet terpisah untuk pribadi dan usaha.
- Agen mengenali struk belanja rumah tangga dari foto sebagai pribadi secara otomatis. Untuk foto, agen boleh menebak "Ambil Pribadi" tetapi selalu bertanya (Ragu).

### Aturan otonomi

- **Yakin:** input chat/suara, kategori "Ambil Pribadi", bukan duplikat, nominal < Rp1.000.000. Pekerjaan kandidat tidak diperlukan.
- **Ragu:** input foto yang ditebak "Ambil Pribadi". Agen menampilkan kartu pertanyaan.
- **Berisiko:** tetap berlaku seperti sebelumnya (duplikat atau nominal ≥ Rp1.000.000).
- Server yang memutuskan, bukan model: bila model mengisi kandidat pekerjaan untuk transaksi pribadi, server mengosongkannya.

## Capabilities

### New Capabilities

- `uang-pribadi`: pencatatan uang usaha yang diambil untuk keperluan pribadi dan pemisahannya dari biaya usaha.

### Modified Capabilities

- `pencatatan-transaksi`: kategori bawaan pengeluaran bertambah "Ambil Pribadi".
- `agen-pencatat`: aturan otonomi untuk transaksi pribadi dari chat/suara.

> Prasyarat: `pencatatan-transaksi` dan `agen-pencatat` masih berupa delta di change `bangun-mvp-servismate`, yang harus di-archive lebih dulu.

## Impact

- **Database:** tidak ada perubahan skema. Kategori disimpan sebagai teks di `transactions.kategori`. Migrasi kecil hanya bila seed `categories` bawaan perlu baris baru (lihat design.md).
- **Domain:** `lib/domain/uang.ts` (`KATEGORI_KELUAR`, `KATEGORI_PRIBADI`, `pengeluaranUsaha`), `lib/domain/otonomi.ts` (fakta `pribadi`), beserta test.
- **Agen:** `lib/agent/skema.ts` (enum kategori), `lib/agent/agen.ts` (instruksi sistem dan penerapan otonomi saat simpan).
- **Pemakai total pengeluaran:** `app/api/cron/mingguan/route.ts`, `components/panel-ekspor-laporan.tsx`, `app/api/laporan/route.ts`, `app/api/analisis/route.ts`, `app/riwayat/page.tsx`.
- **Validasi:** `app/actions.ts` menolak `job_id` untuk kategori "Ambil Pribadi".
- **UI:** `components/panel-catat.tsx`, `components/aksi-transaksi.tsx` (pilihan pekerjaan disembunyikan untuk Ambil Pribadi).
- **Dependensi baru:** tidak ada.
