# Verifikasi

25 Des 2026. Build produksi di komputer, viewport 360×800, penyimpanan lokal (tanpa Supabase), Gemini tiruan yang memanggil `simpan_transaksi`. "Offline" berarti server dimatikan, kecuali disebut lain.

| Yang diuji | Hasil |
|---|---|
| Buka `/pekerjaan` saat offline | halaman offline tampil di alamat itu, tombol dan kotak catat berfungsi, tetap berfungsi setelah build baru |
| Isi cache halaman offline | tidak memuat ID akun yang sedang dipakai |
| Kirim dari Ketik/Suara saat offline | pesan "Internet terputus…", kotak kosong, tanda "Menunggu internet" |
| Tulis di halaman offline, muat ulang | dua catatan tetap ada |
| Event `online` saat kotak berisi teks / kosong | tidak dimuat ulang / dimuat ulang |
| Server hidup lagi | dua catatan terkirim sendiri, pesan "2 catatan offline sudah terkirim.", pertanyaan tampil di Beranda |
| AI sibuk (429) | semua tetap menunggu, "Kirim sekarang" memberi pesan belum berhasil |
| Catatan tidak dipahami | bertanda "Belum dipahami asisten", catatan lain tetap terkirim, "Perbaiki" memindahkan teks |
| Catatan 24 Des diperbaiki dan dikirim 25 Des | transaksi bertanggal 24 Des 2026 |
| Dua halaman terbuka, dua catatan, AI lambat | dua panggilan AI, dua transaksi |
| Jawaban pertama hilang lalu dikirim ulang | satu transaksi, AI tidak dipanggil lagi |
| Penyimpanan HP gagal | pesan "Catatan belum tersimpan…", teks masih ada |
| Hapus lalu online (`navigator.onLine` dipalsukan) | catatan tidak pernah dikirim |
| Ganti akun | catatan A tidak tampil dan tidak terkirim di B, server menjawab 409, terkirim setelah kembali ke A |
| Halaman offline tanpa akun | tanpa kotak catat |

Diuji ulang setelah QA putaran 1:

| Yang diuji | Hasil |
|---|---|
| "Perbaiki" lalu muat ulang | catatan tetap ada di HP |
| "Perbaiki" lalu kirim | satu transaksi pengganti, catatan lama hilang dari HP |
| "Perbaiki" saat kotak berisi atau sedang mengirim | tombol mati |
| Ganti tab saat mengirim | tombol kirim tetap mati, satu panggilan AI, satu transaksi |
| Mengetik saat menunggu jawaban | teks baru tidak ikut terhapus |
| Catatan yang sedang dikirim | bertanda "Sedang dikirim…", tanpa tombol Hapus |
| Halaman offline, internet pulih tanpa event `online` | kembali sendiri dalam 15 detik dan catatan terkirim; tidak dimuat ulang selama kotak berisi atau server mati |
| Halaman offline ditinggalkan lewat menu | catatan langsung terkirim walau halaman lama masih disimpan Next di DOM |
| Jumlah tertunda di Beranda | "2 catatan belum terkirim" sesuai isi antrean, catatan akun lain tidak dihitung |
| Keyboard di daftar catatan (mode pengembangan) | Tab ke "Perbaiki" dan "Hapus", Enter membuka konfirmasi, "Ya, hapus" dan "Batal" terjangkau; garis fokus terlihat; tinggi tombol 44 px |

Konsol hanya berisi kegagalan jaringan dan status 409/422/503 yang sengaja dibuat; tidak ada error dari React.

Test otomatis: `app/api/agen/route.test.ts`, `lib/antrean.test.ts`, `components/panel-akun.test.tsx`.

## Belum terbukti

- HP asli dengan mode pesawat (task 5.2), termasuk iPhone.
- Supabase dan Gemini sungguhan.
- Tamu membuat akun dengan catatan tertunda: mode lokal tidak punya akun. Dasarnya `daftarAkun` memakai `updateUserById` pada ID yang sama.
- Peringatan di tombol Keluar pada layar sungguhan: hanya lewat test komponen.

## QA

Putaran 1: NEEDS WORK (12 temuan). Putaran 2: kode READY; satu saran perbaikan rendah (muat ulang yang terlambat) diterapkan sesudahnya dan diperiksa dengan lint, test, dan build, belum direproduksi di browser. Dua risiko rendah lain dicatat di `design.md`.
