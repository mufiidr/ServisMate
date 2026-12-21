# Tasks

## 1. Status akun dan callback

- [x] 1.1 Tambah `statusAkun()` di `lib/data.ts`: `null` bila `supabaseAktif()` false, selain itu `{ anonim, email }` dari `getClaims()`. Test dengan mock: mode lokal menghasilkan `null`, klaim anonim menghasilkan `anonim: true`, klaim Google menghasilkan email.
- [x] 1.2 Buat `app/auth/callback/route.ts`: tukar `code` menjadi sesi, redirect ke `next` yang aman, `?akun=sudah-dipakai` untuk `identity_already_exists`, dan `?akun=gagal` untuk error lain. Test: `next=https://jahat.com` dan `next=//jahat.com` jatuh ke `/atur`, error dipetakan dengan benar, dan sukses redirect ke `next`.

## 2. Aksi OAuth

- [ ] 2.1 Buat `app/atur/aksi-akun.ts` berisi Server Action `tautkanGoogle()` (`linkIdentity`) dan `masukGoogle()` (`signInWithOAuth`), keduanya dengan `redirectTo` = origin + `/auth/callback?next=/atur`, lalu `redirect(data.url)`. Bila error, redirect ke `/atur?akun=gagal`. Verifikasi: `npm run typecheck` hijau dan klik tombol di lokal membuka halaman persetujuan Google.

## 3. Kartu akun di Atur

- [x] 3.1 Buat `components/panel-akun.tsx` dengan state anonim (judul, teks, tombol "Tautkan akun Google", tautan masuk, konfirmasi "Lanjut masuk"/"Batal") dan state tertaut ("Data kamu tersimpan di akun <email>"), memakai teks persis dari spec. Ikon dari `components/ikon.tsx`, target sentuh ≥ 44 px, dan label aksesibel. Verifikasi dengan test render untuk kedua state serta pesan `gagal` dan `sudah-dipakai`.
- [x] 3.2 Render `PanelAkun` di `app/atur/page.tsx` di atas `PasangPwa`, dengan meneruskan `statusAkun()` dan `searchParams.akun`. Kartu tidak dirender bila status `null`. Verifikasi: tanpa env Supabase, halaman Atur tampil tanpa kartu.
- [x] 3.3 Verifikasi di viewport HP 375 px: kartu anonim, konfirmasi masuk, pesan gagal, dan kartu tertaut tidak terpotong dan kontrasnya memenuhi AA.

## 4. Deploy (pemilik proyek)

- [ ] 4.1 Pemilik proyek membuat OAuth client Google, lalu di Supabase mengaktifkan provider Google, *Allow manual linking*, dan Redirect URL `<domain>/auth/callback` serta `http://localhost:3000/auth/callback`. Agen tidak memasukkan client secret.
- [ ] 4.2 Uji di production dengan HP: buat pekerjaan sebagai anonim, tautkan Google, hapus data situs, "Masuk dengan Google", lalu pastikan pekerjaan kembali dan `user_id` tidak berubah (cek di tabel `jobs`). Uji juga tautkan akun yang sudah dipakai dan batal di Google. Catat hasilnya di `verifikasi.md`.

## 5. Definition of Done

- [x] 5.1 `npm run lint`, `npm run typecheck`, dan `npm test` hijau.
- [ ] 5.2 Semua scenario di `specs/akun-pengguna/spec.md` terbukti oleh test atau verifikasi manual, dan buktinya dicatat di `verifikasi.md`.
- [ ] 5.3 Alur tautkan dan masuk diuji di viewport HP.
- [x] 5.4 Tidak ada secret di diff dan tidak ada `console.error` baru di browser.
- [x] 5.5 `npx @fission-ai/openspec validate tautkan-akun-opsional --strict` lolos.
- [x] 5.6 Semua teks UI dalam Bahasa Indonesia, dan kolom Status di `docs/roadmap.md` diperbarui.
