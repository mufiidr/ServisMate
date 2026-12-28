# Proposal

## Why

Sejak `tambah-pwa-offline`, hanya catatan yang diketik yang bisa dibuat tanpa internet. Teknisi yang menerima barang, dibayar, atau belanja di tempat tanpa sinyal tetap harus mengingat datanya sampai online. Cakupan "ketik saja" diputuskan pada 25 Des 2026; pada 28 Des 2026 pengguna memutuskan memperluasnya ke semua aksi yang menambah data.

## What Changes

Aksi berikut bisa dilakukan tanpa internet, disimpan di HP, lalu terkirim sendiri saat online:

| Aksi | Tempat saat online | KF |
|---|---|---|
| Foto struk | Catat | KF-01, KF-02 |
| Isi manual | Catat | KF-05 |
| Pekerjaan baru, termasuk foto barang | Pekerjaan | KF-06 |
| Pembayaran pelanggan | detail pekerjaan | KF-06 |
| Klaim garansi | detail pekerjaan | KF-18 |
| Pakai spare part dari stok | detail pekerjaan | KF-20 |
| Tambah stok, toko yang dikenali, dan kategori | Pengaturan | KF-20, KF-08, KF-03 |

- Halaman offline menjadi tempat memilih aksi-aksi itu, dengan form yang sama seperti saat online.
- Pilihan pekerjaan, stok, dan kategori tetap tersedia saat offline dari salinan ringkas di HP.
- Pekerjaan yang dibuat offline langsung bisa dipakai untuk pembayaran atau belanja berikutnya, walau belum terkirim.
- Data yang ditolak server tidak hilang: alasannya tampil dan pengguna bisa mengirim lagi atau menghapusnya.
- Saat AI sibuk, data yang tidak butuh AI tetap terkirim.
- Data yang terkirim ulang tidak pernah tercatat ganda, juga saat koneksi putus di tengah penyimpanan biasa.

KF utama: KF-14 (PWA). Prioritas: **Nilai plus**. Nomor urut di `docs/roadmap.md`: 26.

### Out of scope

- Mengubah atau menghapus data yang sudah tersimpan: edit, hapus, ubah status, batal, lunasi utang, tombol + dan − pada stok, kembalikan stok, dan menjawab pertanyaan asisten. Aksi ini bergantung pada keadaan terbaru di server.
- Melihat Beranda, Riwayat, atau detail pekerjaan saat offline. Data yang belum terkirim hanya tampil di daftar "Catatan belum terkirim" dan belum dihitung dalam untung.
- Suara saat offline: pengenalan suara di browser umumnya butuh internet. Teksnya tetap bisa diketik.
- Akun, profil, dan "Isi Data Contoh".
- Mengirim saat aplikasi tertutup, karena tidak didukung iPhone.

### Aturan otonomi

Aturan Yakin/Ragu/Berisiko tidak berubah dan tetap ditegakkan di server.

- **Foto struk dan catatan teks** melewati agen yang sama. Yakin: tersimpan otomatis. Ragu atau berisiko: menjadi draf dan pertanyaannya muncul di Beranda.
- **Aksi lain** adalah isian yang ditentukan sendiri oleh pengguna, jadi tidak melewati agen, sama seperti sekarang.

## Capabilities

### New Capabilities

Tidak ada.

### Modified Capabilities

- `catat-offline`: cakupan diperluas dari catatan teks ke semua aksi yang menambah data.
- `sesi-dan-navigasi`: halaman offline menampilkan pilihan aksi, bukan hanya kotak ketik.
- `akun-pengguna`: salinan data di HP dihapus saat keluar.

## Impact

- **Kode:** `lib/antrean.ts`, `components/catatan-tertunda.tsx`, `app/offline/page.tsx`, `app/layout.tsx`, `app/actions.ts`, `app/api/agen/route.ts`, form di `panel-catat`, `panel-pembayaran`, `panel-garansi`, `panel-stok-pekerjaan`, `panel-atur`, dan `app/pekerjaan/baru`, serta `public/sw.js`.
- **API:** satu route baru, `POST /api/tambah`. `/api/agen` menerima `id`, `dibuat`, dan `pemilik` juga untuk foto.
- **Database:** tidak ada migrasi. **Dependensi:** tidak ada yang baru.
- **Dokumen:** bagian "Batas klaim" di `docs/rencana-video-demo.md` perlu disesuaikan setelah change ini selesai.
