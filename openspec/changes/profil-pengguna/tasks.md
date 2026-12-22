# Tasks

## 1. Database dan Storage

- [x] 1.1 Buat migrasi `supabase/migrations/<tanggal>_profil_pengguna.sql`: tabel `profiles` (design §2), RLS select/update pemilik, `revoke update (username)` dari `authenticated`, izin `select, insert, update, delete` untuk `service_role`, backfill dari `auth.users` berakhiran `@servismate.vercel.app`, bucket privat `avatar` (1 MB, jpeg/png/webp), dan policy select/insert/update/delete per folder `<uid>/`. Verifikasi: migrasi berjalan di Supabase lokal atau production tanpa error, dan akun yang sudah ada punya baris profil.

## 2. Domain

- [x] 2.1 Buat `lib/domain/profil.ts`: `SkemaBiodata` (design §8), `SkemaEmail` (menolak domain internal), dan `SkemaPasswordBaru`. Test di `lib/domain/profil.test.ts`: "0812-3456-7890" menjadi "081234567890", "12ab" ditolak dengan "No. HP harus 8–15 digit.", isian kosong menjadi null, nama 81 karakter ditolak, dan email `x@servismate.vercel.app` ditolak.

## 3. Server

- [x] 3.1 Ubah `daftarAkun` di `app/atur/aksi-akun.ts` ke API admin (design §1): insert profil, lalu `updateUserById` dengan `email_confirm: true`, dan hapus profil bila langkah kedua gagal. Perbarui `app/atur/aksi-akun.test.ts`: berhasil, username dipakai (`23505`), dan kegagalan admin menghapus profil.
- [x] 3.2 Ubah `masukAkun` menerima username atau email (design §4) dengan pesan seragam "Username/email atau password salah.". Test: email langsung ke `signInWithPassword`, username dicari lewat profil, username tanpa profil memakai email internal, dan semua kegagalan memberi pesan yang sama.
- [x] 3.3 Sederhanakan `statusAkun()` menjadi `{ anonim }` dan tambah `profilSaya()` di `lib/data.ts` yang mengembalikan biodata, `username`, `email`, `emailMenunggu`, dan `fotoUrl` (design §2, §3, §7). Perbarui `lib/akun.test.ts`.
- [x] 3.4 Buat `app/akun/aksi-profil.ts`: `simpanBiodata`, `kirimEmail`, `gantiUsername`, `gantiPassword`, `simpanFoto`, `hapusFoto` (design §3, §5–§8), masing-masing dengan pesan persis dari spec. Test di `app/akun/aksi-profil.test.ts` untuk setiap aksi: jalur berhasil dan setiap pesan gagal di spec, termasuk `email_exists`, `over_email_send_rate_limit`, dan rollback ganti username.
- [x] 3.5 Buat `app/auth/konfirmasi/route.ts` (design §3) dengan test untuk `code` valid, `token_hash` valid, dan link tidak valid (redirect ke `/akun?email=gagal`).
- [x] 3.6 Perbarui komentar `lib/supabase/admin.ts`: service role kini juga dipakai aksi akun di server, selalu dengan `sub` dari sesi pengguna sendiri.

## 4. UI

- [x] 4.1 Ganti label isian Masuk menjadi "Username atau email" di `components/panel-akun.tsx`, lalu perbarui `components/panel-akun.test.tsx`.
- [x] 4.2 Buat komponen profil (`components/profil-*.tsx`): kepala profil dengan foto/inisial dan ganti/hapus foto (kompres `kompresGambar(file, 512)`), kartu Biodata, kartu Email (tiga status), kartu Keamanan (ganti username, ganti password), dan Keluar. Semua target sentuh ≥ 44 px dan isian berlabel. Test render: teks dan label di spec tampil untuk status email kosong, menunggu, dan terverifikasi.
- [x] 4.3 Ubah `app/akun/page.tsx`: pengguna masuk melihat profil, pengguna anonim melihat form, dan mode lokal melihat pesan mode lokal. Terjemahkan `?email=ok|gagal` ke pesan di spec.
- [x] 4.4 Verifikasi di viewport 375 px dan desktop (status dipaksa sementara lalu dikembalikan): semua kartu profil rapi, pesan error tampil, dan tidak ada error console.

## 7. Revisi: satu tombol simpan dan atur potongan foto

- [x] 7.1 Ganti aksi `simpanBiodata`, `kirimEmail`, `gantiUsername`, `gantiPassword`, `simpanFoto`, dan `hapusFoto` dengan satu `simpanProfil` (design §9). Test: validasi semua isian sebelum menulis, password lama salah tidak mengubah apa pun, beberapa bagian tersimpan sekaligus, email dan password kosong tidak diubah, foto dan hapus foto, serta pesan "Profil tersimpan." dan "Profil tersimpan. Cek email … untuk konfirmasi.".
- [x] 7.2 Pasang `react-easy-crop`, lalu buat jendela "Atur foto" (lingkaran, slider "Zoom", "Pakai foto", "Batal") yang menghasilkan JPEG 512 × 512 sebagai pratinjau (design §7). Hasil potongan diverifikasi di browser (canvas tidak tersedia di lingkungan test).
- [x] 7.3 Satukan komponen profil menjadi satu form dengan satu tombol "Simpan profil". Test render: tepat satu tombol submit di form profil dan "Keluar" di luar form.
- [x] 7.4 Verifikasi di viewport 375 px dan desktop: atur foto (geser, zoom, batal, pakai), satu tombol simpan, dan pesan error.

## 8. Revisi: Email di kartu Biodata, Keamanan disimpan terpisah

- [x] 8.1 Pecah `simpanProfil` menjadi `simpanProfil` (biodata, foto, email) dan `ubahKeamanan` (username, password) (design §9). Test: masing-masing tidak menyentuh isian milik yang lain, password lama salah tidak mengubah username.
- [x] 8.2 Gabungkan isian email ke kartu "Biodata"; kartu "Keamanan" menjadi form sendiri dengan tombol "Ubah Username dan Password". Test render: dua form, masing-masing satu tombol submit.
- [x] 8.3 Verifikasi di viewport 375 px.

## 9. Revisi: email menunggu disembunyikan, Keamanan buka-tutup

- [x] 9.1 Status email menunggu hanya menampilkan label "Menunggu konfirmasi" tanpa alamat; pesan simpan menjadi "Profil tersimpan. Cek emailmu untuk konfirmasi.". Test render dan aksi.
- [x] 9.2 Kartu Keamanan tertutup sampai "Ubah Username dan Password" ditekan; berisi "Simpan" dan "Batal", tertutup lagi setelah berhasil. Test render: isian keamanan tidak ada saat awal.
- [x] 9.3 Verifikasi di viewport 375 px.

## 5. Setelan dan deploy

- [ ] 5.1 Pastikan `SUPABASE_SERVICE_ROLE_KEY` ada di env Vercel production (pemilik proyek). Verifikasi: membuat akun di preview berhasil.
- [ ] 5.2 Setelah kode ter-deploy, pemilik proyek: pasang SMTP sendiri (Authentication → Emails → SMTP Settings), matikan *Secure email change*, tambahkan `https://servismate.vercel.app/auth/konfirmasi` ke Redirect URLs, ubah template email "Change Email Address" ke link `token_hash` (design §3), lalu nyalakan *Confirm email*.
- [ ] 5.3 Uji di production dengan HP: buat akun tanpa email, isi biodata, tambah email lalu klik link, keluar, masuk dengan email, masuk dengan username, ganti username, ganti password, unggah dan hapus foto.

## 6. Definition of Done

- [x] 6.1 `npm run lint`, `npm run typecheck`, dan `npm test` hijau.
- [ ] 6.2 Semua scenario di `specs/profil-pengguna/spec.md` terbukti oleh test atau verifikasi tercatat di `verifikasi.md`.
- [x] 6.3 Tidak ada secret di diff, tidak ada password atau email lengkap di log, dan service role tidak diimpor dari komponen client.
- [ ] 6.4 `npx @fission-ai/openspec validate profil-pengguna --strict` lolos, dan `tautkan-akun-opsional` sudah diarsipkan lebih dulu.
- [x] 6.5 Semua teks UI dalam Bahasa Indonesia, dan kolom Status di `docs/roadmap.md` diperbarui.
