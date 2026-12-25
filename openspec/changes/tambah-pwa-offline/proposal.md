# Proposal

## Why

Teknisi sering belanja atau bekerja di tempat bersinyal buruk. Sekarang ServisMate hanya bisa mencatat saat online: catatan yang gagal terkirim hanya bertahan selama halamannya tidak ditutup, dan membuka aplikasi tanpa internet tidak memberi cara mencatat sama sekali.

## What Changes

- Catatan yang diketik saat offline disimpan di HP dengan tanda "Menunggu internet", baik dari tab Ketik/Suara maupun dari halaman offline.
- Begitu aplikasi terbuka dan internet ada, catatan dikirim sendiri satu per satu, diproses asisten, lalu masuk ke database.
- Tanggal transaksi mengikuti hari catatan ditulis, bukan hari terkirim.
- Satu catatan tidak pernah menjadi dua transaksi walau terkirim ulang.
- Catatan hanya masuk ke akun yang menulisnya. Keluar akun saat masih ada catatan tertunda diberi peringatan.
- Catatan yang tidak dipahami asisten tetap ada di HP dan bisa diperbaiki atau dihapus.
- Kalimat halaman offline diperbarui karena pencatatan offline kini benar-benar ada.

KF yang dicakup: KF-14 (PWA), KF-15 (catat dengan mengetik).

Prioritas: **Nilai plus**. Nomor urut di `docs/roadmap.md`: 14.

### Out of scope

- Foto struk, Isi Manual, pekerjaan baru, dan input suara saat offline. Sudah dibahas dengan pengguna pada 25 Des 2026: cakupan tetap catatan yang diketik.
- Melihat, mengubah, atau menghapus data yang sudah tersimpan saat offline.
- Mengirim saat aplikasi tertutup. Fitur browser untuk itu tidak ada di iPhone, jadi perilakunya akan berbeda antar-HP.

### Aturan otonomi

Aturan Yakin/Ragu/Berisiko tidak berubah dan tetap ditegakkan di server. Catatan offline melewati agen yang sama:

- **Yakin:** disimpan otomatis, lalu pengguna diberi tahu berapa catatan yang terkirim.
- **Ragu atau berisiko:** disimpan sebagai draf, dan pertanyaannya muncul di Beranda seperti biasa.

## Capabilities

### New Capabilities

- `catat-offline`: menyimpan catatan di HP saat tidak ada internet dan mengirimnya tepat satu kali ke akun yang benar.

### Modified Capabilities

- `sesi-dan-navigasi`: halaman offline menyediakan kotak catat dan tidak memuat ulang saat pengguna sedang mengetik.
- `akun-pengguna`: peringatan catatan tertunda sebelum keluar.

## Impact

- **Kode:** `components/panel-catat.tsx`, `components/panel-akun.tsx`, `components/layar-masuk.tsx`, `app/layout.tsx`, `app/offline/page.tsx`, `app/api/agen/route.ts`, `lib/agent/agen.ts`, `lib/agent/repo.ts`, `lib/supabase/mock.ts`, `public/sw.js`, serta satu modul antrean dan satu komponen baru.
- **API:** `/api/agen` menerima tiga isian opsional untuk catatan teks. Permintaan lama tetap berlaku.
- **Database:** tidak ada migrasi. **Dependensi:** tidak ada yang baru.
