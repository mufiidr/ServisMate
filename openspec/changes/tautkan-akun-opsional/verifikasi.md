# Verifikasi tautkan-akun-opsional

## Otomatis (21 Des 2026)

- `npm run lint`, `npm run typecheck`: hijau. `npm test`: 134 test lolos, termasuk tiga file baru:
  - `lib/akun.test.ts`: `statusAkun` menghasilkan null di mode lokal dan tanpa sesi, `anonim: true` untuk sesi anonim, dan email untuk akun tertaut.
  - `app/auth/callback/route.test.ts`: sukses kembali ke `next`. `https://…`, `//…`, dan `/\…` jatuh ke `/atur`. `identity_already_exists` (query maupun error penukaran) menghasilkan `?akun=sudah-dipakai`. Batal, tanpa kode, dan error lain menghasilkan `?akun=gagal`.
  - `components/panel-akun.test.tsx`: teks persis state anonim, state tertaut, pesan `gagal` dan `sudah-dipakai`, serta kode tak dikenal tidak memunculkan pesan.
- `openspec validate tautkan-akun-opsional --strict`: lolos.

## Manual di dev lokal, viewport 375 px, tanpa env Supabase

| Scenario | Hasil |
|---|---|
| Mode penyimpanan lokal | Kartu tidak tampil, bagian lain Atur tetap tampil, console bersih |
| Pengguna tidak menautkan akun | Semua halaman tetap terbuka tanpa layar login |
| Kartu anonim (status dipaksa sementara di kode, lalu dikembalikan) | Judul, teks, tombol, dan tautan masuk tampil rapi |
| Batal masuk | "Lanjut masuk"/"Batal" muncul, dan Batal mengembalikan kartu ke awal |
| Gagal | Klik "Tautkan akun Google" di mode lokal mengarah ke `/atur?akun=gagal` dan menampilkan "Gagal menautkan akun. Coba lagi." |
| Akun sudah dipakai (tampilan) | `?akun=sudah-dipakai` menampilkan pesan spec |
| State tertaut (tampilan) | Email panjang tetap muat di 375 px |

## Belum terbukti (menunggu setup Supabase + Google oleh pemilik proyek, task 4)

- Tautkan berhasil dengan data tetap ada, dan `user_id` tidak berubah.
- Data terbuka lagi setelah cookie dihapus.
- Masuk di perangkat baru.
- Pesan "sudah dipakai" dari Google sungguhan, serta batal di halaman persetujuan Google.
