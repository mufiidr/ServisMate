# Tasks

## 1. Pembuktian halaman offline

- [x] 1.1 Service worker menyimpan `/offline` tanpa cookie beserta berkas statisnya; pastikan komponen React di halaman itu bisa dipakai saat server mati. Bila tidak, pakai cadangan di design keputusan 9. Verifikasi: build produksi, server dimatikan, buka `/pekerjaan`, tombol uji merespons, dan HTML di cache tidak memuat nama pengguna.

## 2. Server

- [x] 2.1 `/api/agen` menerima `id`, `dibuat`, dan `pemilik`; tolak pemilik berbeda, jawab ID yang sudah tercatat tanpa menjalankan agen, dan pakai `dibuat` sebagai tanggal. Verifikasi: test route untuk kelima keadaan (baru, sudah tercatat, akun berbeda, tanggal kemarin, jam HP di masa depan) dan permintaan lama tanpa isian baru.
- [x] 2.2 Simpan transaksi dengan ID dari HP, tangani `23505`, dan batalkan simpanan setengah jadi. Samakan perilaku ID ganda di mock. Verifikasi: test kiriman berpacu dan test insert pertanyaan yang gagal lalu dikirim ulang.

## 3. Antrean di HP

- [x] 3.1 Buat modul antrean IndexedDB (tambah, daftar per pemilik, tandai, hapus). Verifikasi: uji di browser bahwa catatan bertahan setelah muat ulang dan catatan akun lain tidak ikut terbaca.
- [x] 3.2 Buat pengirim dengan arti jawaban sesuai design keputusan 8. Verifikasi: unit test untuk setiap baris tabel, urutan paling lama dulu, dan berhenti saat server sibuk.

## 4. Tampilan

- [x] 4.1 Tab Ketik/Suara memasukkan catatan ke antrean saat offline atau putus, dan mempertahankan teks bila penyimpanan gagal. Verifikasi: uji layar 360 px dengan jaringan dimatikan sebelum dan di tengah pengiriman.
- [x] 4.2 Daftar catatan tertunda dengan "Kirim sekarang", "Perbaiki", dan "Hapus" berkonfirmasi. Verifikasi: uji layar 360 px, target sentuh 44 px, dan bisa dipakai dengan keyboard.
- [x] 4.3 Pasang pengirim, jumlah tertunda, dan pemberitahuan terkirim di layout; layar masuk menghapus akun terakhir. Verifikasi: dua catatan terkirim sendiri saat online, dan dua tab terbuka tetap menghasilkan dua transaksi.
- [x] 4.4 Halaman offline memakai kotak catat dan daftar yang sama, dengan kalimat baru dan tanpa muat ulang saat ada teks. Verifikasi: semua scenario `sesi-dan-navigasi`.
- [x] 4.5 Peringatan di konfirmasi keluar. Verifikasi: test komponen dengan dan tanpa catatan tertunda.

## 5. Penutup

- [ ] 5.1 Uji alur lengkap di viewport HP dengan build produksi: offline → tulis → tutup → buka → online → satu transaksi bertanggal benar; ganti akun; tamu membuat akun. Catat buktinya di `verifikasi.md`. (sisa: tamu membuat akun, butuh Supabase)
- [ ] 5.2 Minta pengguna menguji mode pesawat di HP asli dan catat hasilnya.
- [x] 5.3 Definition of Done (constitution §8): lint, typecheck, test, build, `validate --strict`, tidak ada secret di diff, tidak ada `console.error` baru di browser, teks UI konsisten.
