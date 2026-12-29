## Context

- Change `tautkan-akun-opsional` (belum diarsipkan) membuat akun dengan memetakan username ke email internal `<username>@servismate.vercel.app`, lewat `updateUser({ email })` lalu `updateUser({ password })` pada sesi anonim. Cara ini hanya jalan bila *Confirm email* di Supabase **mati**.
- Verifikasi email asli butuh kebalikannya: dengan *Confirm email* menyala, Supabase mengirim link konfirmasi saat email diganti (`email_change`), dan email baru aktif setelah link diklik. Ini terbukti di log Auth 22 Des 2026 (`mail.send`, `email_change`, lalu `422` saat password diset pada anonim tanpa email).
- Supabase hanya punya satu setelan *Confirm email* untuk semua alur, jadi kedua kebutuhan bertabrakan bila register tetap lewat `updateUser`.
- `lib/supabase/admin.ts` menyediakan client service role (saat ini khusus cron). `lib/foto.ts` punya `kompresGambar(blob, maks)`. Pola bucket privat per folder `<uid>/` sudah dipakai bucket `struk`.
- Status akun dibaca `statusAkun()` (`lib/data.ts`) dari klaim email.

## Goals / Non-Goals

**Goals:**
- Register tetap tanpa email dan langsung aktif, sambil *Confirm email* menyala untuk email asli.
- Biodata, email terverifikasi, ganti username, ganti password, dan foto profil di halaman `/akun`.
- Masuk dengan username atau email terverifikasi, dengan pesan gagal yang tidak membocorkan apakah akun ada.

**Non-Goals:**
- Lupa password lewat email. Bisa menyusul karena email terverifikasi sudah ada.
- Memakai biodata (nama usaha, alamat) di nota WA atau tanda terima. Itu change terpisah.
- Hapus akun, login sosial, dan verifikasi nomor HP.

## Decisions

### 1. Register lewat API admin, bukan `updateUser`
`daftarAkun` membaca `sub` dari klaim sesi anonim milik pengguna itu sendiri (`getClaims()`), lalu memanggil `supabaseAdmin().auth.admin.updateUserById(sub, { email: emailDariUsername(u), password, email_confirm: true })`. Karena `email_confirm: true`, akun aktif tanpa email walau *Confirm email* menyala, dan `user_id` tetap sama sehingga data anonim tetap miliknya. Setelah itu aksi menyisipkan baris `profiles` dan memanggil `refreshSession()`.
Pengecekan duplikat: insert `profiles` dengan username unik dilakukan **sebelum** `updateUserById`; pelanggaran unik (`23505`) menjadi "Username sudah dipakai.". Bila `updateUserById` gagal, baris profil dihapus lagi.
*Alternatif:* tetap `updateUser` dan bangun verifikasi email sendiri (tabel token + pengirim email). Ditolak karena butuh layanan email dan logika token buatan sendiri, padahal Supabase sudah menyediakannya.

### 2. Tabel `profiles`
```
profiles(user_id uuid pk references auth.users on delete cascade,
         username text not null unique check (username ~ '^[a-z0-9._]{3,20}$'),
         nama_lengkap text, nama_usaha text, no_hp text, alamat text,
         foto_path text, updated_at timestamptz default now())
```
RLS: `select` dan `update` hanya `user_id = auth.uid()`. Insert dan perubahan `username` hanya lewat service role (aksi server), sehingga pengguna tidak bisa merebut username lewat API langsung. Kolom `username` dicabut dari hak `update` role `authenticated` (`revoke update (username)`). Backfill: migrasi menyisipkan profil untuk setiap `auth.users` yang email-nya berakhiran `@servismate.vercel.app`, dengan username dari bagian sebelum `@`.
`statusAkun()` tetap ringan (dipakai Beranda) dan hanya mengembalikan `{ anonim }`. Halaman `/akun` memakai `profilSaya()`, yang membaca `profiles`, `getUser()` (email dan `new_email`), dan signed URL foto. Pengguna dengan email di klaim tetapi tanpa baris profil memakai `usernameDariEmail()` sebagai cadangan.

### 3. Email asli lewat alur `email_change` Supabase
`kirimEmail(formData)` memvalidasi email (Zod `z.email()`, maks. 254), menolak domain `servismate.vercel.app`, lalu memanggil `supabase.auth.updateUser({ email }, { emailRedirectTo: <origin>/auth/konfirmasi })`. Supabase mengirim link ke alamat baru dan menyimpannya di `new_email` sampai dikonfirmasi; email login lama tetap berlaku sampai saat itu. Error `email_exists` menjadi "Email sudah dipakai akun lain.".
*Secure email change* harus **mati**, karena bila menyala Supabase juga meminta konfirmasi dari alamat lama, sedangkan alamat internal tidak bisa menerima surat.
Bila *Confirm email* ternyata mati, Supabase langsung memasang email tanpa verifikasi; aksi mendeteksinya (`data.user.email` sudah sama dengan email baru), mengembalikan email login lama lewat API admin, dan menampilkan "Verifikasi email belum aktif. Hubungi admin.".
Route `app/auth/konfirmasi/route.ts` menangani `?code=` (`exchangeCodeForSession`) dan `?token_hash=&type=email_change` (`verifyOtp`), lalu mengarahkan ke `/akun?email=ok` atau `/akun?email=gagal`. Template email "Change Email Address" diarahkan ke `{{ .SiteURL }}/auth/konfirmasi?token_hash={{ .TokenHash }}&type=email_change`, supaya link tetap berhasil walau dibuka di HP atau browser lain (alur `code` butuh cookie dari browser yang meminta). Halaman menerjemahkan kode itu ke pesan dari spec.
Status di bagian Email: klaim email yang bukan domain internal berarti "Terverifikasi"; `new_email` dari `getUser()` berarti "Menunggu konfirmasi"; alamat yang menunggu tidak ditampilkan.

### 4. Masuk dengan username atau email
`masukAkun` memeriksa apakah isian mengandung "@".
- Email: `signInWithPassword({ email, password })` langsung. Email yang belum terverifikasi belum menjadi email login, jadi otomatis gagal.
- Username: server membaca `profiles.user_id` untuk username itu dengan service role, lalu `auth.admin.getUserById()` untuk email login saat ini (internal atau asli). Bila profil tidak ada, sistem mencoba `emailDariUsername()` untuk akun lama.
Semua kegagalan menghasilkan "Username/email atau password salah.". Pencarian email hanya terjadi di server dan tidak pernah dikirim ke browser.

### 5. Ganti username
Aksi memvalidasi dengan `SkemaAkun.shape.username`, memperbarui `profiles.username` lewat service role (unik, `23505` menjadi "Username sudah dipakai."), lalu, **bila email login masih internal**, `updateUserById(uid, { email: emailDariUsername(baru), email_confirm: true })`. Bila langkah kedua gagal, username di profil dikembalikan. Pengguna dengan email asli hanya berubah di profil, karena login username selalu dicari lewat profil.

### 6. Ganti password
Aksi memverifikasi password lama dengan `signInWithPassword` memakai email login saat ini (sesi tetap milik pengguna yang sama). Gagal berarti "Password sekarang salah.". Bila berhasil, aksi memanggil `updateUser({ password })`.

### 7. Foto profil
Bucket privat `avatar` (maks. 1 MB, jpeg/png/webp), path `<uid>/avatar`, dengan policy select/insert/update/delete per folder seperti bucket `struk`. Setelah memilih file, browser membuka jendela "Atur foto" (`<dialog>` bawaan) berisi `react-easy-crop` (`aspect 1`, `cropShape "round"`, slider zoom 1–3, cubit dua jari bawaan library). "Pakai foto" menggambar area terpilih (`croppedAreaPixels`) ke canvas 512 × 512 dan menghasilkan JPEG kualitas 0.85 sebagai pratinjau. Blob itu (atau penanda `hapus_foto`) ikut dikirim bersama form profil, lalu server memeriksa tipe dan ukuran, mengunggah dengan `upsert: true` memakai sesi pengguna, dan menyimpan `foto_path`. Tampilan memakai `createSignedUrl` 1 jam yang dibuat di server.
*Alternatif:* pemotong buatan sendiri. Ditolak karena geser, cubit dua jari, dan batas tepi yang benar di HP lebih banyak kode daripada satu dependency kecil (`react-easy-crop`, MIT, tanpa dependency lain).

### 8. Biodata
Zod `SkemaBiodata` di `lib/domain/profil.ts`: semua isian di-trim, string kosong menjadi `null`, batas panjang dari spec, dan no. HP dinormalkan (buang spasi, `-`, `+`) lalu wajib `^\d{8,15}$`. Update lewat client sesi pengguna (RLS).

### 9. UI dan satu aksi simpan
`/akun` bagi pengguna masuk berisi dua `<form>`. Form pertama: kartu kepala (foto/inisial, nama, @username, "Ganti foto", "Hapus foto") dan kartu "Biodata" yang memuat isian biodata serta email, diakhiri tombol "Simpan profil" (Server Action `simpanProfil`). Form kedua: kartu "Keamanan" yang awalnya hanya berisi tombol "Ubah Username dan Password"; menekannya membuka isian username, password sekarang, password baru, konfirmasi password, serta tombol "Simpan" (Server Action `ubahKeamanan`) dan "Batal". Setelah tersimpan isian tertutup lagi dan pesannya tetap tampil. Username dan password dipisah karena jarang diubah dan menyentuh login. "Keluar" berada di luar kedua form. Tiap form memakai `useActionState`, dipanggil dari `onSubmit` (bukan `action`) supaya React tidak mengosongkan semua isian saat ada error; setelah berhasil hanya isian password dan email yang dikosongkan.
Urutan `simpanProfil`: (1) validasi semua isian; (2) biodata; (3) foto atau hapus foto; (4) email paling akhir karena mengirim surat. Urutan `ubahKeamanan`: (1) validasi; (2) bila password baru diisi, verifikasi password lama sehingga password lama yang salah tidak mengubah apa pun; (3) username; (4) password. Bila sebuah langkah gagal di tengah, pesan kegagalan langkah itu tampil dan langkah sebelumnya tetap tersimpan, karena tiap langkah menyentuh layanan berbeda (database, Auth, Storage) tanpa transaksi bersama. Form Masuk mengganti label "Username" menjadi "Username atau email" dengan `autoComplete="username"`.

## Risks / Trade-offs

- [SMTP bawaan Supabase hanya beberapa email per jam] → task devops memasang SMTP sendiri (mis. Resend, gratis 3.000/bulan). Sampai itu terpasang, menambah email bisa gagal dengan `over_email_send_rate_limit`, yang dipetakan ke "Terlalu banyak permintaan email. Coba lagi nanti.".
- [Service role dipakai di aksi pengguna] → setiap aksi admin hanya memakai `sub` dari sesi pengguna itu sendiri, tidak pernah dari input form. `server-only` mencegah impor ke client. Komentar di `admin.ts` diperbarui.
- [Enumerasi username] → pesan masuk seragam. Pembatasan laju bawaan Supabase pada `/token` tetap berlaku.
- [Menyalakan lagi *Confirm email* sebelum kode baru ter-deploy] → register lama (`updateUser`) akan gagal. Urutan rilis: deploy kode dulu, baru ubah setelan (task 1.x).
- [Backfill username bentrok] → tidak mungkin, karena email internal sudah unik.

## Migration Plan

1. Jalankan migrasi `profiles` + bucket `avatar` (termasuk backfill) lebih dulu. Kode lama tidak memakai tabel ini, jadi aman.
2. Merge dan deploy kode. Register baru menulis ke `profiles` lewat API admin, sehingga gagal bila migrasi belum jalan, dan tetap jalan dengan *Confirm email* mati maupun menyala.
3. Pemilik proyek: pasang SMTP sendiri, matikan *Secure email change*, tambahkan `https://servismate.vercel.app/auth/konfirmasi` ke Redirect URLs, lalu nyalakan *Confirm email*.
4. Uji di production.

Rollback: revert kode lalu matikan lagi *Confirm email*. Tabel `profiles` boleh tetap ada, karena tidak dipakai kode lama.

## Open Questions

- Penyedia SMTP: Resend dipakai sebagai contoh karena gratis dan mudah. Pemilik proyek boleh memilih penyedia lain tanpa mengubah kode.
