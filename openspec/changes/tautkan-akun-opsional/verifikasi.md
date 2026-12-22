# Verifikasi tautkan-akun-opsional (username + password)

Catatan versi Google sebelumnya diganti, karena versi itu dihapus sebelum pernah aktif.

## Otomatis (22 Des 2026)

- `npm run lint` dan `npm run typecheck`: hijau. `npm test`: semua lolos, termasuk:
  - `lib/domain/akun.test.ts`: "an", "andi servis", dan username 21 karakter ditolak dengan pesan spec. " Andi_Servis " menjadi "andi_servis". Password 7 karakter ditolak, 8 diterima. Pemetaan username ↔ email internal konsisten.
  - `lib/akun.test.ts`: `statusAkun` menghasilkan null di mode lokal dan tanpa sesi. Klaim tanpa email menghasilkan anonim. `andi_servis@servismate.local` menghasilkan username "andi_servis".
  - `app/atur/aksi-akun.test.ts`: input tidak valid tidak memanggil Supabase. Buat akun memanggil `updateUser` email lalu password, lalu `refreshSession`. `email_exists` menghasilkan "Username sudah dipakai.". Password diulang sekali lalu menghasilkan gagal umum. Error yang dilempar menghasilkan gagal umum. Masuk memakai email internal. Kredensial salah dan format salah memberi pesan yang sama. Error lain menghasilkan gagal umum. Username dikembalikan bersama pesan, dan password tidak pernah dikembalikan.
  - `components/panel-akun.test.tsx`: teks persis tampilan anonim, isian berlabel, password bertipe `password` dengan `autoComplete="new-password"`, dan tampilan sudah masuk dengan tombol Keluar tanpa isian password.
- `openspec validate tautkan-akun-opsional --strict`: lolos.

## Manual di dev lokal, viewport 375 px, tanpa env Supabase

Untuk tampilan anonim dan sudah masuk, status dipaksa sementara di `app/atur/page.tsx`, lalu dikembalikan (dicek dengan grep).

| Scenario | Hasil |
|---|---|
| Mode penyimpanan lokal | Kartu tidak tampil, bagian lain Atur tetap tampil, console bersih |
| Kartu anonim | Judul, teks, isian Username/Password, teks bantuan lupa password, "Buat akun", dan "Sudah punya akun? Masuk" tampil rapi |
| Username tidak valid ("andi servis") | Pesan aturan username muncul sebagai alert |
| Gagal karena layanan (mode lokal) | "Gagal memproses akun. Coba lagi." muncul. Username tetap terisi, password dikosongkan |
| Form masuk dan Batal | Peringatan "tidak akan ikut pindah", tombol Masuk/Batal. Batal kembali ke form buat akun |
| Sudah masuk | "Masuk sebagai andi.teknisi_bogor20" (20 karakter) muat, dan tombol Keluar tampil |
| Batal keluar / Ya, keluar | Konfirmasi tampil. Batal menutupnya. Ya, keluar kembali ke `/atur` tanpa error |

## Belum terbukti (menunggu setup Supabase oleh pemilik proyek, task 5)

- Buat akun berhasil dengan `user_id` tetap sama dan data tetap ada.
- Username sudah dipakai dan password salah, keduanya dengan Supabase sungguhan.
- Data terbuka lagi setelah cookie dihapus, dan masuk di perangkat baru.
- Keluar menghasilkan sesi anonim baru yang kosong.
- Supabase menerima domain `servismate.local`, dan email langsung aktif saat *Confirm email* mati.
