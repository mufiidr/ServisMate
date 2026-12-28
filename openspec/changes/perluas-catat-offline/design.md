# Design

## Context

- Antrean di `lib/antrean.ts` sudah menangani simpan di HP, kirim berurutan, satu tab pengirim, pemilik catatan, dan kirim ulang tanpa ganda. Saat ini isinya hanya teks untuk `/api/agen`.
- Form lain memakai Server Action. Pemanggilannya gagal sebagai error biasa saat offline, tidak punya kode status, dan ID aksinya bisa berubah setelah deploy, sehingga tidak cocok untuk data yang menunggu berjam-jam.
- Halaman aplikasi dirender di server. Saat offline, setiap alamat menampilkan `/offline`, jadi form harus tersedia di sana beserta pilihan pekerjaan dan stoknya.

## Goals / Non-Goals

**Goals:** semua aksi penambah data memakai satu antrean yang sama, tanpa hilang, ganda, salah akun, atau salah urutan.

**Non-Goals:** sinkronisasi dua arah, membuka data lama saat offline, mengubah data saat offline.

## Decisions

1. **Satu antrean, isinya diperluas.** Baris di object store `catatan` mendapat `jenis`, `isi` (nilai form), dan `foto` (Blob, opsional). Baris lama tanpa `jenis` dibaca sebagai teks, sehingga catatan yang sedang menunggu di HP pengguna tetap terkirim setelah pembaruan dan versi IndexedDB tidak perlu naik.
2. **`POST /api/tambah`** menerima `{ id, jenis, dibuat, pemilik, isi }`, divalidasi Zod per `jenis`. Fungsi penyimpan dipindah dari `app/actions.ts` ke satu modul server dan hanya dipanggil route ini. Form memakai jalur yang sama saat online dan offline, sehingga putus di tengah pengiriman juga aman. Alternatif memanggil Server Action dari antrean ditolak karena alasan di Context.
3. **Skema form dipindah ke `lib/domain`** agar HP memeriksa isian dengan aturan yang sama sebelum menyimpan. Isian salah langsung diberi tahu, bukan baru ketahuan saat terkirim. Server tetap memeriksa ulang.
4. **ID dari HP menjadi primary key baris utama:**

   | Jenis | Tabel | Kiriman ulang |
   |---|---|---|
   | isi manual, foto, teks | `transactions` | baris sudah ada → selesai |
   | pekerjaan | `jobs` | baris sudah ada → selesai |
   | pembayaran | `transactions` | baris sudah ada → tidak dicatat lagi, tetapi pengecekan lunas diulang |
   | garansi | `warranty_claims`, dan biayanya di `transactions` dengan ID yang sama | klaim ada → selesai; hanya biaya yang ada → lanjutkan klaimnya |
   | pakai stok | `stock_usages` | baris sudah ada → selesai |
   | stok, kategori | `stock_items`, `categories` | baris sudah ada → selesai |
   | toko dikenali | `category_rules` | dicocokkan dengan nama toko, hasilnya sama |

   Primary key menolak salinan kedua, jadi tidak perlu migrasi. ID yang ternyata milik akun lain tidak terbaca karena RLS dan dijawab sebagai isian tidak valid.
5. **Pakai stok mencatat pemakaian lebih dulu, lalu mengurangi stok.** Bila pengurangan gagal, pemakaiannya dihapus. Urutan sekarang (stok dulu) bisa mengurangi stok dua kali bila kiriman terputus di tengah.
6. **Tanggal dari saat ditulis.** `dibuat` (WIB) mengisi `tanggal_masuk`, tanggal garansi, dan tanggal pembayaran yang dikosongkan. Tanggal yang dipilih pengguna di form tidak diubah. Waktu HP yang lebih maju diganti waktu server.
7. **Arti jawaban server** memperluas tabel di design `tambah-pwa-offline`:

   | Jawaban | Tindakan |
   |---|---|
   | Berhasil atau sudah tercatat | hapus dari antrean |
   | 400/422, termasuk ditolak aturan | tandai gagal beserta alasannya, lanjut |
   | AI sibuk, lambat, atau belum aktif; atau kiriman yang butuh AI putus atau dijawab 5xx | lewati semua yang butuh AI pada putaran ini, lanjutkan yang lain |
   | 401, 409; atau kiriman tanpa AI yang putus atau gangguan | berhenti, coba pada pemicu berikutnya |

   Hasil fungsi penyimpan mendapat penanda gangguan supaya kegagalan database tidak dianggap penolakan.
8. **Urutan terjaga dari yang paling lama.** Pekerjaan offline selalu terkirim sebelum pembayaran atau belanja yang memakainya. Isian yang memakai pekerjaan yang belum terkirim ikut antre walau HP sudah online. Foto dan teks yang dilewati karena AI sibuk tidak menahan yang lain, karena tidak ada isian lain yang bergantung padanya.
9. **Salinan pilihan di HP.** Komponen layout yang sudah mengirim ID pengguna juga mengirim daftar ringkas: pekerjaan yang belum batal (ID, nama, status, sisa tagihan), stok (ID, nama, jumlah), dan nama kategori tambahan. Layout dirender ulang setelah setiap perubahan data, jadi salinannya mengikuti. Disimpan di `localStorage` per akun dan dihapus di layar masuk. Nomor telepon dan alamat tidak ikut. Pekerjaan lunas dibatasi yang garansinya masih berlaku. Bila pembacaannya gagal, salinan lama dipertahankan dan halaman tetap tampil.
10. **Foto disimpan sebagai Blob setelah dikecilkan** dengan `kompresGambar` yang ada. Saat online, foto diunggah ke `<uid>/<id>.jpg` (struk) atau `<uid>/perangkat/<id>.jpg`; jawaban "sudah ada" dianggap berhasil. Foto barang yang ditolak Storage tidak menahan pekerjaannya, sama seperti sekarang. Paling banyak 20 foto menunggu (perkiraan 8 MB), diputuskan pengguna pada 28 Des 2026. Batas 5 MB di constitution §3 berlaku untuk cache aplikasi; foto yang menunggu adalah data pengguna yang hilang dari HP begitu terkirim.
11. **Data yang ditolak** menampilkan isinya, alasan dari server, tombol "Kirim lagi", dan "Hapus". "Perbaiki" tetap khusus teks. Membuka kembali setiap form dengan isian lama ditolak karena menambah banyak kode untuk kejadian yang jarang: isian sudah diperiksa di HP.
12. **Halaman offline memakai komponen form yang sama** dengan pilihan aksi di atasnya. Isian di halaman ini selalu lewat antrean, juga bila internet sudah kembali, karena halamannya bisa dimuat ulang. Bila foto sudah penuh, pekerjaan tetap disimpan tanpa fotonya. Versi cache service worker dinaikkan.

Tidak ada migrasi, policy RLS baru, dependensi baru, atau tool agen baru.

## Risks / Trade-offs

- [Sisa tagihan atau stok di HP sudah usang] → HP hanya menampilkan perkiraan; server memutuskan dan alasannya tampil bila ditolak.
- [Dua HP memakai akun yang sama saat offline] → keduanya bisa mencatat pembayaran yang sama. Server menolak bila melebihi sisa tagihan; selebihnya terlihat di Riwayat.
- [Pekerjaan offline dihapus sebelum terkirim] → pembayaran yang memakainya ditolak dengan alasan "Pekerjaan tidak ditemukan." dan tetap terlihat di daftar.
- [Data pelanggan di HP] → nama, dan nomor telepon pekerjaan yang belum terkirim, terbaca orang yang bisa membuka aplikasi di HP itu. Salinan pilihan dihapus saat keluar; antrean tetap ada tetapi tidak ditampilkan ke akun lain.
- [Data browser dihapus atau HP hilang] → semua yang belum terkirim ikut hilang. Taruhannya kini lebih besar dari sekadar catatan teks.
- [Server berhenti di antara dua penulisan] → pemakaian stok bisa tercatat tanpa mengurangi stok. Peluangnya kecil dan terlihat di Pengaturan.
- [Satu query tambahan di layout] → dibaca di dalam `Suspense`, jadi tidak menahan halaman.

## Migration Plan

Arsipkan `lengkapi-laporan-dan-pesan-gangguan` dan `tambah-pwa-offline` lebih dulu. Deploy biasa. Membatalkan berarti mengembalikan commit; baris berjenis baru yang masih di HP tidak terbaca benar oleh versi lama, jadi pembatalan dilakukan hanya bila perlu.
