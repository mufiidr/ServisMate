# Verifikasi perluas-catat-offline

Tanggal: 28 Des 2026. Build produksi (`next build`), viewport 360x780, database tiruan di memori, Gemini tiruan. Jaringan diputus lewat perantara TCP, jadi permintaan benar-benar gagal dan database tetap hidup.

## Uji di browser

| Alur | Hasil |
|---|---|
| Sembilan jenis form dan foto struk diisi di halaman offline (10 data, termasuk pekerjaan dengan foto barang) | Semua masuk "Catatan belum terkirim" dengan ringkasan yang benar |
| Pekerjaan TV Mbak Tini Rp200.000, DP Rp50.000, belanja Rp45.000, 1 Elco dari stok (Rp7.500) dibuat offline | Tercatat satu kali: sisa Rp150.000, untung Rp147.500, foto barang tampil, stok Elco 2 menjadi 1 |
| Pembayaran Rp0 saat offline | "Nominal harus lebih dari 0", tidak masuk antrean |
| Internet kembali saat form pekerjaan terisi sebagian (18 detik) | Halaman tidak dimuat ulang, isian tetap ada |
| Server menyimpan pekerjaan tetapi jawabannya diputus | Dikirim ulang, tetap satu pekerjaan |
| AI sibuk | 8 data terkirim, foto dan catatan teks menunggu; terkirim setelah AI pulih |
| Sisa tagihan berkurang dari HP lain | "Perlu dicek", "Pembayaran melebihi sisa tagihan Rp20.000", data berikutnya tetap diproses |
| Foto buram | "Perlu dicek" beserta alasan dan fotonya; "Kirim lagi" berhasil setelah asisten bisa membacanya |
| Online: pekerjaan baru, pembayaran, pembayaran berlebih, struk contoh | Sama seperti sebelumnya |
| Internet putus di halaman detail | Pembayaran masuk antrean, angka di halaman tidak berubah |
| Keluar akun | Salinan pilihan terhapus; halaman offline tanpa pilihan aksi |
| Masuk sebagai akun lain | Pekerjaan dan antrean akun lama tidak tampil |
| Target sentuh dan keyboard | Tidak ada target di bawah 44 px pada pilihan aksi dan form Isi Manual; pilihan aksi bisa dibuka dengan Enter; tidak ada geser menyamping |

Diuji ulang setelah QA putaran 1 (build baru, cache browser uji dikosongkan):

| Alur | Hasil |
|---|---|
| Offline: simpan Pemasukan, lalu internet kembali | Halaman memuat ulang sendiri dalam 20 detik, Pemasukan tercatat satu kali |
| Agen menjawab error 500 saat catatan teks lebih dulu di antrean | Pemasukan tetap terkirim; catatan teks menunggu dan terkirim setelah AI pulih |
| Online: simpan Pemasukan di Isi Manual | "Tersimpan.", nominal kosong, jenis tetap Pemasukan |
| Jam dimajukan sehari saat Isi Manual terbuka (setelah QA putaran 2) | Tanggal ikut maju; tanggal yang dipilih sendiri (20 Des) tetap dipakai |
| Jam dimajukan sehari di halaman offline, form kosong, lalu online | Halaman tetap memuat ulang sendiri |

Kiriman stok dan pembayaran yang tumpang tindih serta jawaban 504 hanya diuji lewat test otomatis.

Pesan error di console hanya permintaan jaringan yang sengaja diputus atau ditolak (422, 500, 503).

## Uji otomatis

Vitest: 309 test. `app/api/tambah/route.test.ts` mencakup kirim dua kali untuk setiap jenis, akun lain, tanpa sesi, gangguan database, pembayaran dan garansi yang terputus di tengah, stok, dan dua kiriman tumpang tindih.

## Belum terbukti

- HP asli dengan mode pesawat (task 5.2).
- Supabase dan Gemini sungguhan, terutama jawaban Storage saat foto yang sama diunggah dua kali.
- 20 foto di penyimpanan HP asli; batasnya hanya diuji lewat unit test.
