# Proposal

## Why

Audit UI/UX di layar 390×844 menemukan empat hal yang bisa merugikan teknisi: satu ketukan menghapus semua data, pelunasan tercatat tanpa metode bayar, tombol chatbot menutupi tombol lain, dan angka utama Beranda membingungkan ("Rugi Bersih -Rp330.000" di atas "Untung dari pekerjaan Rp612.500"). Layar juga menampilkan terlalu banyak hal sekaligus, dan beberapa istilah tidak umum bagi teknisi ("Atur", "Agen", "PWA", "Tempo").

## What Changes

**Mencegah salah langkah**
- Mengisi ulang data contoh saat sudah ada data wajib dikonfirmasi, karena menghapus semua catatan.
- "Tandai Lunas" menanyakan uang diterima lewat Tunai, Transfer, atau QRIS sebelum mencatat sisa tagihan.
- Di HP, tombol chatbot pindah ke header sehingga tidak menutupi tombol lain.
- Angka utama Beranda menjadi untung servis bulan ini. "Uang Masuk" dan "Uang Keluar" juga menjadi angka bulan ini.

**Menyederhanakan tiga layar**
- **Beranda:** kartu "Belum Dibayar Pelanggan", kartu "Utang ke toko", dan daftar "Peringatan" digabung menjadi satu daftar "Perlu Ditindak". Satu pekerjaan hanya muncul sekali, dan tiga hal terpenting tampil lebih dulu.
- **Pekerjaan:** filter "Aktif", "Selesai", dan "Semua". Edit dan Hapus hanya ada di detail pekerjaan. Total belum dibayar pelanggan pindah ke sini.
- **Riwayat:** Edit dan Hapus muncul setelah transaksi dibuka. Ekspor dan laporan pinjaman berada di balik satu tombol "Laporan". Total utang tampil pada filter "Utang Toko".

**Memakai istilah umum**
- "Atur" menjadi "Pengaturan", "Agen" menjadi "Asisten", "Tempo" menjadi "Utang", dan istilah lain di spec `istilah-antarmuka`.
- Sapaan di dalam aplikasi seragam memakai "kamu".

KF yang dicakup: KF-03, KF-10, KF-13, KF-15, dan KF-17 (tampilan saja).

Prioritas: **Nilai plus**. Usulan nomor urut di `docs/roadmap.md`: 23.

### Out of scope

- Penyederhanaan form Pekerjaan Baru, form catat manual, detail pekerjaan, dan pembagian halaman Pengaturan. Menunggu uji coba dengan 2–3 teknisi.
- Fitur baru, dark mode, dan animasi.
- Perubahan nilai kategori di database, nama tool AI, URL halaman, dan istilah "agen AI" di dokumen lomba.

### Aturan otonomi

Aturan Yakin/Ragu/Berisiko tidak berubah. Yang berubah hanya sebutan di layar, dari "Agen" menjadi "Asisten". Pertanyaan yang menunggu jawaban tetap tampil di Beranda, di atas "Perlu Ditindak".

## Capabilities

### New Capabilities
- `istilah-antarmuka`: istilah baku, sapaan, dan ukuran target sentuh yang seragam di seluruh layar aplikasi.

### Modified Capabilities
- `beranda-peringatan`: kartu saldo memakai untung servis bulan ini; kartu piutang, kartu utang, dan peringatan digabung menjadi satu daftar.
- `data-contoh`: pengisian ulang data contoh wajib dikonfirmasi.
- `sesi-dan-navigasi`: menu "Pengaturan" dan letak tombol chatbot.
- `pekerjaan-servis`: metode bayar saat menandai lunas, filter daftar, dan letak Edit/Hapus.
- `pencatatan-transaksi`: nama kategori yang tampil serta letak Edit/Hapus dan laporan di Riwayat.
- `utang-toko`: label "Utang" menggantikan "Tempo".
- `uang-pribadi`: nama tampilan "Keperluan Pribadi".
- `agen-pencatat`: sapaan pada langkah kerja asisten.
- `ringkasan-mingguan`: label kartu memakai "Uang Masuk", "Uang Keluar", "Sisa Uang", dan "Belum Dibayar Pelanggan".

## Impact

- **Halaman:** `app/page.tsx`, `app/pekerjaan/page.tsx`, `app/riwayat/page.tsx`, `app/atur/page.tsx`.
- **Komponen:** navigasi, chatbot, tombol status, baris transaksi, panel atur, panel catat, panel ekspor, dan kartu pertanyaan.
- **Logika:** `lib/domain/pekerjaan.ts` (untung servis bulanan, daftar tindakan), `lib/domain/uang.ts` (label kategori), `app/actions.ts` (metode bayar saat lunas, penanganan gagal reset), serta pesan di `lib/agent` dan `app/api/chatbot`.
- **Database, dependensi, dan environment variable:** tidak ada perubahan.
- **Change lain:** delta ini menimpa requirement dari change yang belum di-archive, jadi harus di-archive paling akhir.
