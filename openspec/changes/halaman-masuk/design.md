# Design

## Context

Sesi tamu dibuat di tiga tempat: `proxy.ts` (kunjungan halaman), `denganPengguna` di `lib/supabase/server.ts`, dan `getUser` di `lib/supabase/browser.ts`. Bila pembuatan sesi gagal, `tandaiSupabaseOffline` membuat seluruh proses server beralih ke penyimpanan di memori.

`daftarAkun` hanya bisa mengubah tamu menjadi akun. `masukAkun` sudah bisa dipakai tanpa sesi. Header dan menu ada di `app/layout.tsx` untuk semua halaman.

## Goals / Non-Goals

**Goals:** satu pintu pembuatan akun tamu, satu ketukan untuk mencoba, dan tidak ada pengguna lama yang kehilangan sesi.

**Non-Goals:** membersihkan akun tamu lama, memindahkan data tamu, dan kembali ke halaman semula setelah masuk.

## Decisions

1. **Gerbang di `proxy.ts`.** Tidak ada sesi + permintaan halaman → redirect ke `/masuk`. Tidak ada sesi + `/api/*` → 401 JSON. Ada sesi + `/masuk` → redirect ke `/`. `/auth/konfirmasi` dilewatkan. Alternatif: cek di setiap halaman, ditolak karena mudah terlewat.
2. **Bedakan "tidak ada sesi" dan "layanan gagal".** Redirect hanya bila `getClaims` tidak menghasilkan sesi dan tidak ada error jaringan. Pada gangguan (jaringan, 429, 5xx), cookie sesi diteruskan seperti semula dan aksi akun menolak bekerja, agar sesi tamu tidak tertimpa. Tanpa pembedaan ini, gangguan singkat akan melempar pengguna ke layar masuk.
3. **`denganPengguna` tidak lagi membuat tamu.** Tanpa sesi, fungsi ini memanggil `redirect("/masuk")` di luar `try/catch`. Server action dan navigasi di dalam aplikasi ikut tertangani. `getUser` di browser mengembalikan `user: null`, dan pemanggilnya sudah menangani itu.
4. **Aksi baru `masukTamu`** di `app/atur/aksi-akun.ts` menjadi satu-satunya pemanggil `signInAnonymously`. Bila sesi sudah ada, langsung ke Beranda. Bila gagal, kembalikan pesan dan jangan panggil `tandaiSupabaseOffline`, karena satu kegagalan akan memindahkan semua pengguna di proses itu ke memori.
5. **`daftarAkun` tanpa sesi** memakai `admin.createUser` (email internal, `email_confirm: true`), lalu menyimpan `profiles`, lalu `signInWithPassword`. Bila profil gagal disimpan, hapus pengguna yang baru dibuat di permintaan itu saja. Jalur tamu → akun di `/akun` tidak berubah. Alternatif: buat tamu dulu lalu ubah, ditolak karena pendaftaran gagal akan meninggalkan akun tamu.
6. **Menyembunyikan header dan menu** dengan satu aturan CSS `body:has([data-layar-masuk])` yang memberi `display: none`, sehingga juga hilang dari pembaca layar. Alternatif: route group dengan layout terpisah, ditolak karena memindahkan semua halaman.
7. **Mode lokal memakai gerbang yang sama** dengan cookie `servismate-local-uid`, agar alur tamu bisa diuji tanpa Supabase. Memori hanya dipakai di mode lokal.
8. **Tanpa parameter tujuan.** Semua pilihan menuju Beranda. Ini lebih sederhana dan menutup celah open redirect.
9. **Identitas di menu** dimuat komponen server di dalam `Suspense` dan dikirim sebagai anak ke `NavSamping`, dengan "Akun" sebagai fallback. Komponen ini membaca sesi tanpa `denganPengguna`, karena layout juga dipakai `/masuk`; memakai `denganPengguna` di sana akan menimbulkan redirect berulang.
10. **Gangguan tidak lagi memakai memori.** Selama Supabase gagal, aplikasi memakai klien kosong yang menolak penulisan, lalu mencoba lagi setelah 30 detik. Cadangan lama melaporkan sukses padahal catatan hanya ada di memori, dan bisa memakai id bersama sehingga data antarakun tercampur.

Tidak ada perubahan skema atau policy RLS. Tidak ada dependensi baru.

## Risks / Trade-offs

- [Satu langkah tambahan bagi juri] → "Coba Tanpa Akun" menjadi tombol utama, satu ketukan ke Beranda.
- [Batas pembuatan akun tamu per IP di Supabase; `masukTamu` berjalan di server Vercel sehingga pengguna bisa berbagi IP] → risiko ini sudah ada, dan berkurang karena bot tidak lagi membuat akun. Periksa batasnya di Authentication → Rate Limits sebelum demo.
- [Supabase mati saat demo: pengunjung baru tidak bisa masuk] → pesan jelas lebih aman daripada menyimpan catatan di memori yang bisa hilang. Pastikan proyek Supabase tidak dijeda.
- [Browser lama tanpa dukungan `:has()` menampilkan menu] → menu tetap aman, karena setiap tautannya kembali ke layar masuk.
- [Tautan konfirmasi dibuka di browser lain] → pesan gagal diteruskan ke layar masuk lewat `?email=gagal`.

## Migration Plan

Deploy biasa tanpa migrasi. Cookie sesi tidak berubah, jadi pengguna lama tidak terpengaruh. Rollback cukup dengan revert commit.

## Open Questions

Tidak ada.
