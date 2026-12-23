# Design

## Context

Supabase mengembalikan paling banyak 1.000 baris per permintaan tanpa memberi error. `denganPengguna` mengembalikan klien kosong saat gangguan, sehingga pembacaan berhasil dengan data kosong.

## Goals / Non-Goals

**Goals:** angka uang selalu dari semua catatan, dan gangguan tidak pernah terlihat seperti data hilang.

**Non-Goals:** pencatatan offline, paginasi di database, agregasi SQL.

## Decisions

1. **Satu pembantu `semuaBaris`** mengambil halaman 1.000 baris sampai habis, dengan urutan yang diakhiri `id` agar tidak ada baris terlewat atau ganda. Alternatif fungsi agregat SQL ditolak: butuh migrasi dan menduplikasi rumus uang di `lib/domain`.
2. **Angka laporan dan baris CSV disusun di server.** Browser hanya menerima hasilnya, bukan semua transaksi berikut rinciannya.
3. **Filter dan cari tetap di memori**, tetapi atas semua transaksi. Layar menampilkan 100 baris, lalu bertambah lewat `?tampil=`.
4. **Pembacaan saat gangguan melempar error** ke `app/error.tsx`. Satu layar menggantikan semua halaman kosong, dan detail pekerjaan tidak salah dianggap "tidak ditemukan". Alternatif spanduk per halaman ditolak karena "Belum ada pekerjaan" tetap tampil di bawahnya. Penulisan tidak berubah.
5. **Catat hanya menyegarkan halaman setelah berhasil**, agar isian tidak tergantikan layar gangguan.
6. **Kalimat offline mengikuti kenyataan.** Aplikasi belum menyimpan catatan saat offline, jadi teksnya "dimuat ulang otomatis", bukan "disinkronkan". Halaman offline memuat ulang saat event `online`. Versi cache service worker dinaikkan supaya teks baru sampai ke HP yang sudah memasang.

## Risks / Trade-offs

- Riwayat membaca semua transaksi setiap dibuka → cukup untuk ribuan baris; batasnya dicatat di kode.
- Satu kegagalan membuat server itu menampilkan layar gangguan sampai 30 detik (jeda yang sudah ada) → sebelumnya halaman kosong selama waktu yang sama.
