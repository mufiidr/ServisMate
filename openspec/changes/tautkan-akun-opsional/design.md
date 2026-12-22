# Design

## Context

Lihat proposal.md, bagian Why. Kondisi kode saat ini (versi Google sudah ter-merge ke `main`, tetapi belum pernah aktif karena OAuth Google tidak disiapkan):

- `proxy.ts` dan `denganPengguna()` (`lib/supabase/server.ts`) memanggil `signInAnonymously()` bila belum ada klaim sesi. Kalau Supabase tidak aktif atau gagal, aplikasi memakai cookie `servismate-local-uid` dan mock (`supabaseAktif()` bernilai false).
- `app/atur/page.tsx` merender `PanelAkun` dari `statusAkun()` di dalam `Suspense`, lalu meneruskan `searchParams.akun`.
- `app/atur/aksi-akun.ts` berisi `tautkanGoogle`/`masukGoogle`, dan `app/auth/callback/route.ts` menukar kode OAuth. Keduanya akan dihapus.
- `supabaseBrowser()` hanya membungkus `auth.getUser` dan `storage`. Semua tabel memakai RLS `auth.uid()`.
- Setelan Auth diatur lewat dashboard Supabase (tidak ada `supabase/config.toml`).

## Goals / Non-Goals

**Goals:**
- Membuat akun dari sesi anonim tanpa mengganti `user_id`.
- Masuk dan keluar dengan username + password, tanpa email asli dan tanpa layanan pihak ketiga.
- Tidak mengubah `browser.ts`, mock, RLS, `proxy.ts`, atau alur kunjungan pertama.

**Non-Goals:**
- Tabel pengguna atau hash password buatan sendiri.
- Reset password, ganti username, atau menggabungkan dua `user_id`.

## Decisions

### 1. Supabase Auth, bukan tabel pengguna sendiri
Akun disimpan di `auth.users` milik database Supabase proyek, dan password di-hash bcrypt oleh Supabase. Sesi tetap JWT Supabase, sehingga `auth.uid()` di RLS terus berlaku tanpa perubahan.
*Alternatif:* tabel `users` + hash + sesi buatan sendiri. Ditolak karena RLS `auth.uid()` tidak lagi berlaku, semua query harus pindah ke service role, dan risiko keamanannya jauh lebih besar (keputusan pemilik proyek).

### 2. Username dipetakan ke email internal
Supabase Auth hanya menerima email atau nomor HP sebagai identitas. `lib/domain/akun.ts` memetakan username ke `<username>@servismate.vercel.app`. Email ini tidak pernah dikirimi surat, karena konfirmasi email dimatikan. Domain ini milik proyek (deploy Vercel) dan tidak punya MX record, sehingga tidak bisa menerima surat. Versi awal memakai `servismate.local`, tetapi Supabase menolaknya (`email_address_invalid`, log Auth 22 Des 2026), karena domain berakhiran `.local` diblokir. `usernameDariEmail()` membalik pemetaan untuk tampilan.
Validasi Zod (`SkemaAkun`): username `^[a-z0-9._]{3,20}$` setelah `trim().toLowerCase()`, dan password minimal 8 karakter (maksimal 72, batas bcrypt).
*Alternatif:* login dengan nomor HP sebagai identitas Supabase. Ditolak karena provider Phone di Supabase mewajibkan SMS (berbayar).

### 3. Buat akun lewat `updateUser` pada sesi anonim
Server Action `daftarAkun(prev, formData)` memvalidasi input, lalu memanggil `supabase.auth.updateUser({ email })` dan `supabase.auth.updateUser({ password })` secara berurutan pada client `supabaseServer()`. Karena *Confirm email* dimatikan, email langsung aktif, `is_anonymous` menjadi false, dan `user_id` tetap sama. Bila langkah password gagal setelah email tersimpan, langkah itu diulang sekali. Bila tetap gagal, aksi mengembalikan "Gagal memproses akun. Coba lagi." Pengguna bisa mengirim ulang form, karena `updateUser({ email })` dengan email yang sama tidak berubah apa-apa.
Pemetaan error: `email_exists` atau `user_already_exists` menjadi "Username sudah dipakai.", dan error lain menjadi pesan gagal umum.
*Alternatif:* `supabaseAdmin().auth.admin.updateUserById(...)`. Ditolak karena memperluas pemakaian service role, yang menurut `lib/supabase/admin.ts` hanya untuk tugas cron.

### 4. Masuk dan keluar
- `masukAkun(prev, formData)` memanggil `signInWithPassword({ email, password })`. Bila berhasil, sesi anonim di cookie diganti. Untuk error apa pun dari kredensial (`invalid_credentials`), pesannya "Username atau password salah."
- `keluarAkun()` memanggil `signOut({ scope: "local" })`, lalu `redirect("/akun")`. Saat halaman dibuka, `proxy.ts` membuat sesi anonim baru seperti biasa.
- Setiap aksi yang berhasil memanggil `revalidatePath("/", "layout")` supaya semua halaman membaca data pemilik baru.

### 5. Status akun dari klaim sesi
`statusAkun()` mengembalikan `null` bila `supabaseAktif()` bernilai false (diperiksa lagi setelah `denganPengguna()`). Selain itu, fungsi ini mengembalikan `{ anonim, username }`: `anonim` bernilai true bila klaim tidak punya email, dan `username` berasal dari `usernameDariEmail(email)`. Pengecekan lewat email lebih andal daripada `is_anonymous`, karena mock dan sesi lama tidak selalu membawa klaim itu.

### 6. Halaman Akun, banner, dan popup
Form akun pindah dari Atur ke halaman `app/akun/page.tsx` (lebar `max-w-sm`, di tengah). Ikon akun (`Ikon nama="akun"`) di header HP dan menu samping desktop menautkan ke `/akun`. Beranda memanggil `statusAkun()` bersama data lain; bila `anonim`, Beranda merender `BannerAkun` (tautan biasa) dan `PopupAkun`. `PopupAkun` adalah client component dengan `<dialog>` bawaan (`showModal`, Esc menutup, fokus terkunci), dibuka saat mount bila `sessionStorage` belum berisi penanda "nanti saja". "Nanti saja" menulis penanda itu lalu menutup dialog. Penanda per sesi dipilih agar ajakan tidak mengganggu dalam satu kunjungan, tetapi muncul lagi di kunjungan berikutnya.
`components/panel-akun.tsx` tetap satu client component dengan tiga tampilan: buat akun, masuk (dengan peringatan dan tombol Batal), dan sudah masuk (dengan konfirmasi keluar di dalam kartu). Form memakai `useActionState` untuk menampilkan pesan error dari aksi tanpa query string, sehingga `searchParams.akun` dan `PESAN_AKUN` tidak dipakai lagi. Isian password memakai `type="password"` dan `autoComplete` (`new-password` / `current-password`) supaya pengelola password HP bisa menyimpannya.

## Risks / Trade-offs

- [Supabase menolak domain email internal] → sudah terjadi dengan `.local`, lalu diganti `servismate.vercel.app` (punya A record, tanpa MX). Bila domain itu juga ditolak, ganti satu konstanta `DOMAIN_AKUN`.
- [Popup dianggap mengganggu] → muncul paling banyak sekali per sesi browser, bisa ditutup dengan "Nanti saja" atau Esc, dan tidak tampil bagi pengguna yang sudah punya akun.
- [*Confirm email* masih aktif di dashboard] → `updateUser({ email })` hanya mengirim email konfirmasi dan akun tidak terbentuk. Task deploy mewajibkan setelan ini, dan uji production membuktikannya.
- [Lupa password berarti tidak bisa masuk] → teks bantuan di form buat akun: "Simpan password kamu baik-baik. Lupa password hanya bisa diatur ulang oleh admin." Pemilik proyek bisa mengatur ulang lewat dashboard Supabase.
- [Data anonim tertinggal saat masuk atau keluar] → peringatan eksplisit di form masuk dan konfirmasi keluar.
- [Tebak password berulang] → Supabase Auth membatasi permintaan masuk per IP. Pesan error tidak membedakan username salah dari password salah.
- [Pengguna anonim lama menumpuk] → di luar cakupan, sama seperti sekarang.

## Migration Plan

Tidak ada migrasi skema.
1. Pemilik proyek, di Supabase → Authentication → Providers → Email: pastikan provider aktif dan **Confirm email** dimatikan. Setelan Google dan Redirect URL dari versi sebelumnya tidak dibutuhkan.
2. Deploy kode. Route `/auth/callback` hilang, tetapi tidak ada yang memakainya karena OAuth Google belum pernah aktif.

Rollback: revert commit untuk menyembunyikan halaman Akun dan ajakan. Akun yang sudah dibuat tetap valid karena `user_id` tidak berubah.
