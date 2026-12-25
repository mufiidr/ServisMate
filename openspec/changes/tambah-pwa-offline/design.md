# Design

## Context

- Catatan teks dikirim dari `components/panel-catat.tsx` ke `POST /api/agen`, yang menjalankan agen lalu menyimpan lewat `repo.simpanTransaksi`: empat insert berurutan, tidak atomik.
- `jalankanAgen` sudah menerima parameter `sekarang`, tetapi route belum mengisinya.
- Service worker menyajikan `/offline` di alamat yang gagal dibuka. Berkas JS halaman itu belum tentu ada di cache, sehingga saat ini halamannya memakai skrip sebaris.
- Constitution §3 menetapkan IndexedDB untuk penyimpanan di perangkat.

## Goals / Non-Goals

**Goals:** catatan tidak hilang, tidak ganda, dan tidak salah akun.

**Non-Goals:** sinkronisasi dua arah, membaca data saat offline, Background Sync.

## Decisions

1. **ID catatan dibuat di HP dan menjadi `transactions.id`.** Primary key yang sudah ada menolak salinan kedua, jadi tidak perlu migrasi. Sebelum menjalankan agen, route memeriksa apakah ID itu sudah ada, supaya kiriman ulang tidak memakai kuota AI. Bila dua kiriman berpacu, yang kalah mendapat `23505` dan diminta mencoba lagi, karena yang menang masih bisa gagal; percobaan berikutnya menemukan ID itu. Alternatif `cek_duplikat` ditolak: hanya bekerja bila ada nama toko, dan bergantung pada tebakan model.
2. **Simpanan setengah jadi dibatalkan.** Bila insert rincian, langkah, atau pertanyaan gagal, transaksinya dihapus (anaknya ikut lewat `on delete cascade`) lalu error diteruskan. Bila pembatalan itu juga gagal, tersisa draf tanpa pertanyaan: kiriman ulang menunggu dua menit, lalu membuang draf itu dan memprosesnya lagi. Tanpa ini, keputusan 1 akan menganggap transaksi tanpa pertanyaan sebagai selesai. Alternatif fungsi RPC ditolak karena butuh migrasi. Gangguan database dijawab 503 `GANGGUAN`, tidak lagi dikembalikan ke model, supaya catatan tidak salah ditandai "Belum dipahami asisten".
3. **Semua catatan teks membawa ID**, juga saat online. Karena itu, putus di tengah pengiriman boleh langsung masuk antrean, menggantikan pesan "Cek Riwayat dulu sebelum mengirim lagi".
4. **Antrean di IndexedDB dengan API bawaan browser**, satu object store: `{ id, teks, dibuat, pemilik, gagal }`. Pembungkusnya kecil sehingga library `idb` tidak diperlukan. Aplikasi meminta `navigator.storage.persist()` saat catatan pertama disimpan.
5. **Pengirim satu komponen di layout.** Pemicunya: aplikasi dibuka, event `online`, aplikasi kembali terlihat, setiap 60 detik selama masih ada yang menunggu, dan tombol "Kirim sekarang". Jeda 60 detik dipakai untuk server yang sibuk, karena event `online` tidak muncul saat itu. `navigator.locks` memastikan hanya satu tab mengirim. Setiap permintaan punya batas waktu 70 detik, sedikit di atas `maxDuration` server. Background Sync ditolak karena tidak ada di Safari.
6. **Pemilik catatan.** Layout mengirim ID pengguna ke komponen pengirim, yang menyimpannya sebagai "akun terakhir" di HP untuk dipakai halaman offline. Layar masuk menghapusnya. Saat mengirim, ID itu ikut dan server membandingkannya dengan sesi; bila berbeda, jawabannya 409 dan tidak ada yang disimpan. Pemeriksaan di server adalah penjaga utamanya, karena sesi bisa berganti di tab lain. ID tamu tidak berubah saat dibuatkan akun, jadi catatannya tetap cocok.
7. **Kontrak `/api/agen` untuk `jenis: "chat"`** bertambah tiga isian opsional yang divalidasi Zod: `id` (uuid), `dibuat` (waktu ISO), `pemilik` (teks, dibandingkan persis dengan ID sesi). `dibuat` di masa depan diganti waktu server. ID bukan pengenal milik model: model tidak pernah melihat atau mengisinya.
8. **Arti jawaban server:**

   | Jawaban | Tindakan |
   |---|---|
   | Berhasil atau sudah tercatat | hapus dari antrean |
   | 400, atau 422 `AGEN_GAGAL` | tandai "Belum dipahami asisten", lanjut ke berikutnya |
   | 409 akun berbeda | biarkan, berhenti |
   | Lainnya (401, 5xx, `AI_LAMBAT`, putus) | biarkan, berhenti, coba pada pemicu berikutnya |

9. **Halaman offline memakai komponen React yang sama.** Saat dipasang, service worker mengambil `/offline` lalu ikut menyimpan berkas `/_next/static` yang disebut di HTML-nya. `/offline` diambil tanpa cookie agar identitas pengguna tidak ikut tersimpan di cache. React terbukti berjalan ketika halaman disajikan di alamat lain (task 1.1), jadi pengalihan ke `/offline` tidak diperlukan.

Tidak ada migrasi, policy RLS baru, dependensi baru, atau tool agen baru. RLS `pemilik` yang ada tetap membatasi baca dan tulis.

## Risks / Trade-offs

- [Data browser dihapus atau HP hilang sebelum catatan terkirim] → catatan ikut hilang. Teks UI menyebut "disimpan di HP ini", bukan "tersimpan".
- [Safari bisa menghapus data situs yang lama tidak dibuka] → `persist()` mengurangi risikonya; ikon di layar utama lebih aman.
- [Banyak catatan menghabiskan kuota Gemini] → dikirim satu per satu dan berhenti saat server sibuk.
- [Server berhenti tepat setelah menyimpan transaksi "yakin", sebelum rinciannya] → kiriman ulang menganggapnya sudah tercatat. Total, kategori, dan pekerjaannya benar, tetapi nama barang dan jejak agen hilang.
- [Tab ditutup di tengah pengiriman] → tab lain bisa menampilkan "Sedang dikirim…" sampai online lagi. Catatannya tidak hilang.
- [Pengguna menghapus transaksi sebelum HP menerima jawabannya] → kiriman ulang bisa membuatnya lagi. Jeda ini sangat pendek dan transaksinya terlihat di Riwayat.
- [Tamu masuk ke akun lain sebelum catatannya terkirim] → catatannya tidak pernah terkirim, sama seperti data tamu lainnya. Form masuk sudah memperingatkan "Catatan yang dibuat di HP ini sebelum masuk tidak akan ikut pindah."
- [Isi catatan terbaca orang yang memegang HP] → sama dengan aplikasi yang sedang masuk; catatan akun lain tidak ditampilkan.

## Migration Plan

Arsipkan `lengkapi-laporan-dan-pesan-gangguan` lebih dulu, karena change ini mengubah requirement halaman offline yang ditambahkan di sana.

Deploy biasa. Versi cache service worker dinaikkan agar halaman offline baru sampai ke HP yang sudah memasang. Untuk membatalkan, kembalikan commit; catatan yang masih di HP tidak terkirim sampai fitur dipasang lagi.
