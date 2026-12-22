# Tasks

## 1. Sesi

- [x] 1.1 Tambah aksi `masukTamu` di `app/atur/aksi-akun.ts`. Verifikasi: test untuk berhasil, sesi sudah ada (tidak membuat tamu kedua), dan gagal (pesan tampil, tidak beralih ke penyimpanan memori).
- [x] 1.2 Ubah `proxy.ts` menjadi gerbang sesuai design §1, §2, dan §7. Verifikasi: test untuk halaman tanpa sesi, API tanpa sesi (401), `/masuk` dengan sesi, `/auth/konfirmasi`, error jaringan, dan mode lokal.
- [x] 1.3 Hapus pembuatan tamu di `denganPengguna` dan `supabaseBrowser`. Verifikasi: test `denganPengguna` tanpa sesi mengarah ke `/masuk`; `signInAnonymously` hanya tersisa di `masukTamu`.
- [x] 1.4 `keluarAkun` mengarah ke `/masuk`. Verifikasi: test aksi, dan scenario "Keluar" di viewport HP.

## 2. Layar masuk

- [x] 2.1 `daftarAkun` mendukung pengguna tanpa sesi sesuai design §5. Verifikasi: test untuk berhasil, username dipakai, profil gagal (pengguna baru dihapus), dan gagal masuk otomatis; test jalur tamu → akun tetap hijau.
- [x] 2.2 Buat `app/masuk/page.tsx` dengan tiga pilihan, form "Masuk" dan "Daftar" yang memakai ulang isian dari `components/panel-akun.tsx`, dan pesan `?email=gagal`. Verifikasi: scenario layar masuk di 360×800, target sentuh minimal 44 px.
- [x] 2.3 Sembunyikan header, menu, dan tombol chatbot di layar masuk. Verifikasi: tidak tampil dan tidak bisa difokus dengan Tab di HP dan desktop.
- [x] 2.4 Tampilan mode lokal tanpa "Masuk" dan "Daftar". Verifikasi: scenario "Mode penyimpanan lokal" di viewport HP.

## 3. Ajakan buat akun

- [x] 3.1 Banner dan popup di `app/page.tsx` hanya untuk tamu yang punya pekerjaan atau transaksi. Verifikasi: scenario tamu baru dan popup setelah ada catatan.

- [x] 3.2 Tampilkan identitas akun di menu samping desktop sesuai design §9. Verifikasi: scenario pemilik akun, tamu, dan gagal dimuat di 1280×800; `/masuk` tanpa sesi tidak redirect berulang; nama 80 karakter tidak melebarkan menu.

## 4. Integrasi dan Definition of Done

- [ ] 4.1 Uji dengan proyek Supabase percobaan di viewport HP: coba tanpa akun → tambah pekerjaan → buat akun → keluar → masuk lagi, dan data tetap ada. Verifikasi: hasil dan jumlah akun yang terbuat dicatat di `verifikasi.md`.
- [x] 4.2 Perbarui `README.md` tentang alur tamu dan pengecekan Rate Limits sebelum demo. Verifikasi: langkahnya bisa diikuti.
- [ ] 4.3 Checklist Definition of Done (constitution §8):
  - [ ] Semua scenario di delta spec terpenuhi dan dibuktikan dengan test atau bukti manual yang dicatat
  - [x] `npm run lint`, `npm run typecheck`, dan `npm test` hijau
  - [x] Alur utama diuji di viewport HP
  - [x] Tidak ada secret di diff dan tidak ada `console.error` baru di browser
  - [x] `npx @fission-ai/openspec validate halaman-masuk --strict` lolos
  - [x] Teks UI berbahasa Indonesia dan konsisten

## Workflow follow-up

- Archive setelah qa-reality-checker memberi status READY, dan setelah `bangun-mvp-servismate`, `tautkan-akun-opsional`, dan `profil-pengguna` di-archive.
