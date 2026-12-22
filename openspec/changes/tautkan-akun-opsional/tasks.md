# Tasks

## 1. Domain akun

- [x] 1.1 Buat `lib/domain/akun.ts`: `DOMAIN_AKUN`, `SkemaAkun` (Zod, username di-trim dan dikecilkan lalu `^[a-z0-9._]{3,20}$`, password 8–72 karakter, pesan persis dari spec), `emailDariUsername()`, dan `usernameDariEmail()`. Test di `lib/domain/akun.test.ts`: "an" dan "andi servis" ditolak, "Andi_Servis" menjadi "andi_servis", password 7 karakter ditolak, dan pemetaan bolak-balik konsisten.

## 2. Status akun dan pembersihan Google

- [x] 2.1 Ubah `statusAkun()` di `lib/data.ts` menjadi `{ anonim, username }` berdasarkan ada atau tidaknya email di klaim. Perbarui `lib/akun.test.ts`: mode lokal dan tanpa sesi menghasilkan null, klaim tanpa email menghasilkan anonim, dan klaim `andi_servis@servismate.local` menghasilkan username "andi_servis".
- [x] 2.2 Hapus `app/auth/callback/route.ts` dan `route.test.ts`. Verifikasi: `grep -r "auth/callback\|Google" app components lib` tidak menemukan sisa kode Google, dan `npm run typecheck` hijau.

## 3. Server Action akun

- [x] 3.1 Tulis ulang `app/atur/aksi-akun.ts` menjadi `daftarAkun`, `masukAkun` (`(prev, formData) => { pesan } | null`), dan `keluarAkun`, sesuai design §3–4: validasi `SkemaAkun`, `updateUser` email lalu password (password diulang sekali bila gagal), `signInWithPassword`, `signOut({ scope: "local" })`, `revalidatePath`, dan pemetaan error ke pesan spec. Mode lokal mengembalikan pesan gagal umum.
- [x] 3.2 Test `app/atur/aksi-akun.test.ts` dengan `supabaseServer` di-mock: input tidak valid tidak memanggil Supabase; buat akun memanggil `updateUser` dua kali; `email_exists` menghasilkan "Username sudah dipakai."; kredensial salah menghasilkan "Username atau password salah."; error lain menghasilkan "Gagal memproses akun. Coba lagi."; dan password tidak pernah muncul di nilai kembalian.

## 4. Kartu akun di Atur

- [x] 4.1 Ubah `components/panel-akun.tsx` sesuai design §6: tampilan buat akun (teks bantuan lupa password), tampilan masuk (peringatan, Masuk, Batal), dan tampilan sudah masuk ("Masuk sebagai <username>", Keluar dengan konfirmasi "Ya, keluar"/"Batal"). Pakai `useActionState`, isian berlabel, `type="password"` + `autoComplete`, dan target sentuh ≥ 44 px. Hapus `PESAN_AKUN`.
- [x] 4.2 Sesuaikan `app/atur/page.tsx`: lepaskan `searchParams` dan teruskan `statusAkun()` saja. Kartu tetap tidak dirender bila status null.
- [x] 4.3 Perbarui `components/panel-akun.test.tsx`: teks persis untuk ketiga tampilan, label isian, dan isian password bertipe `password`.
- [x] 4.4 Verifikasi di viewport HP 375 px (tanpa env Supabase, status dipaksa sementara lalu dikembalikan): ketiga tampilan, konfirmasi keluar, Batal, pesan error, dan username panjang tidak terpotong. Pastikan juga kartu tidak tampil di mode lokal.

## 5. Deploy (pemilik proyek)

- [x] 5.1 Pemilik proyek, di Supabase → Authentication → Providers → Email: provider aktif dan **Confirm email** dimatikan. Setelan Google dari versi sebelumnya boleh dibiarkan atau dimatikan.
- [ ] 5.2 Uji di production dengan HP: buat pekerjaan sebagai anonim, buat akun, cek `user_id` di tabel `jobs` tidak berubah, hapus data situs, masuk lagi, dan pastikan data kembali. Uji juga username terpakai, password salah, dan keluar. Bila Supabase menolak domain email internal, ganti `DOMAIN_AKUN` lalu ulangi. Catat hasilnya di `verifikasi.md` (ganti catatan versi Google).

## 7. Revisi: domain dan tempat ajakan (22 Des 2026)

- [x] 7.1 Ganti `DOMAIN_AKUN` menjadi `servismate.vercel.app` (Supabase menolak `.local`, `email_address_invalid`), lalu perbarui test domain dan aksi. Verifikasi: test akun lolos.
- [x] 7.2 Tambah ikon `akun` di `components/ikon.tsx`, tautan "Akun" ke `/akun` di header HP (`app/layout.tsx`) dan menu samping desktop (`components/nav-bawah.tsx`), berlabel aksesibel dan target sentuh ≥ 44 px.
- [x] 7.3 Buat `app/akun/page.tsx` yang merender `PanelAkun` di tengah dengan lebar `max-w-sm`, atau "Akun belum tersedia di mode penyimpanan lokal." bila `statusAkun()` null. Hapus kartu akun dari `app/atur/page.tsx`, dan ubah redirect `keluarAkun` ke `/akun`.
- [x] 7.4 Buat `components/ajakan-akun.tsx` berisi `BannerAkun` dan `PopupAkun` (`<dialog>` bawaan, penanda "nanti saja" di `sessionStorage`), lalu render di Beranda hanya bila `statusAkun()?.anonim`. Test render: teks banner dan popup sesuai spec.
- [x] 7.5 Verifikasi di viewport HP 375 px dan desktop (status dipaksa sementara lalu dikembalikan): popup muncul, "Nanti saja" menutup dan tidak muncul lagi setelah reload, banner tetap ada, halaman Akun rapi, dan Atur tanpa form akun. Di mode lokal: tidak ada banner atau popup, dan halaman Akun menampilkan pesan mode lokal.

## 6. Definition of Done

- [x] 6.1 `npm run lint`, `npm run typecheck`, dan `npm test` hijau.
- [ ] 6.2 Semua scenario di `specs/akun-pengguna/spec.md` terbukti oleh test atau verifikasi manual, dan buktinya dicatat di `verifikasi.md`.
- [ ] 6.3 Alur buat akun, masuk, dan keluar diuji di viewport HP.
- [x] 6.4 Tidak ada secret di diff, tidak ada password di log, dan tidak ada `console.error` baru di browser.
- [x] 6.5 `npx @fission-ai/openspec validate tautkan-akun-opsional --strict` lolos.
- [x] 6.6 Semua teks UI dalam Bahasa Indonesia, dan kolom Status di `docs/roadmap.md` diperbarui.
