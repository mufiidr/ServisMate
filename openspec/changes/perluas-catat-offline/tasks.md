# Tasks

## 1. Server

- [x] 1.1 Pindahkan skema form ke `lib/domain` dan fungsi penyimpan ke satu modul server; buat `POST /api/tambah` dengan validasi, pemeriksaan pemilik, dan arti jawaban sesuai design keputusan 7. Verifikasi: test route untuk isian salah, akun berbeda, tanpa sesi, dan gangguan database.
- [x] 1.2 Isi manual, pekerjaan, stok, toko, dan kategori memakai ID dan `dibuat` dari HP. Verifikasi: test kirim dua kali untuk setiap jenis, dan tanggal masuk pekerjaan yang terkirim besoknya.
- [x] 1.3 Pembayaran dan klaim garansi aman dikirim ulang. Verifikasi: test putus sebelum status lunas, putus di antara biaya dan klaim, dan pembayaran melebihi sisa.
- [x] 1.4 Pakai stok mencatat pemakaian lebih dulu. Verifikasi: test kirim dua kali, stok habis, dan pengurangan yang gagal; test stok yang ada tetap lolos.
- [x] 1.5 `/api/agen` menerima `id`, `dibuat`, dan `pemilik` untuk foto. Verifikasi: test foto terkirim ulang tanpa memanggil AI lagi.

## 2. Antrean di HP

- [x] 2.1 Perluas baris antrean (`jenis`, `isi`, `foto`, alasan gagal); baris lama tetap terkirim. Verifikasi: test campuran baris lama dan baru.
- [x] 2.2 Pengirim per jenis, melewati yang butuh AI saat AI sibuk, dan mengunggah foto lebih dulu. Verifikasi: unit test setiap baris tabel design keputusan 7, urutan, unggahan yang sudah ada, dan batas 20 foto.
- [x] 2.3 Salinan pilihan dari layout ke HP, ditambah pekerjaan dari antrean, dan dihapus di layar masuk. Verifikasi: test isi salinan tanpa nomor telepon, dan ganti akun di browser.

## 3. Form

- [x] 3.1 Satu hook pengganti Server Action untuk form penambah data: periksa di HP, kirim, dan antrekan bila putus. Terapkan di Isi Manual dan Pengaturan. Verifikasi: uji online dan offline di 360 px; perilaku online tidak berubah.
- [x] 3.2 Terapkan di pekerjaan baru beserta foto barang. Verifikasi: online tetap membuka halaman detail; offline masuk daftar tunggu.
- [x] 3.3 Terapkan di pembayaran, garansi, dan pakai stok, termasuk untuk pekerjaan yang belum terkirim. Verifikasi: pekerjaan lalu DP dibuat offline dan terkirim berurutan.
- [x] 3.4 Foto struk saat offline atau putus. Verifikasi: foto terkirim dan menjadi pertanyaan atau transaksi setelah online.

## 4. Halaman offline dan daftar tunggu

- [x] 4.1 Rancang pilihan aksi di halaman offline untuk 360 px (dirancang langsung, tanpa ui-ux-designer), lalu bangun dengan komponen form yang sama. Verifikasi: semua aksi bisa dipakai dengan server dimatikan pada build produksi, target sentuh 44 px, dan bisa dengan keyboard.
- [x] 4.2 Daftar tunggu menampilkan ringkasan setiap jenis, tanda "Perlu dicek", alasan, dan "Kirim lagi". Verifikasi: uji penolakan pembayaran dan foto buram.
- [x] 4.3 Tidak memuat ulang selama ada form yang terisi; naikkan versi cache service worker. Verifikasi: scenario `sesi-dan-navigasi`.

## 5. Penutup

- [x] 5.1 Uji alur lengkap di viewport HP dengan build produksi: pekerjaan baru → DP → belanja → foto struk, semuanya offline → tutup → buka → online → tercatat satu kali dengan untung yang benar. Catat di `verifikasi.md`.
- [ ] 5.2 Minta pengguna menguji mode pesawat di HP asli dan catat hasilnya.
- [x] 5.3 Sesuaikan "Batas klaim" di `docs/rencana-video-demo.md` dan status roadmap.
- [x] 5.4 Definition of Done (constitution §8): lint, typecheck, test, build, `validate --strict`, tidak ada secret di diff, tidak ada `console.error` baru di browser, teks UI konsisten.
