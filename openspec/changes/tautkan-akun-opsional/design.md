# Design

## Context

Lihat proposal.md, bagian Why. Kondisi kode saat ini:

- `proxy.ts` dan `denganPengguna()` (`lib/supabase/server.ts`) memanggil `signInAnonymously()` bila belum ada klaim sesi. Kalau Supabase tidak aktif atau gagal, aplikasi memakai cookie `servismate-local-uid` dan mock (`supabaseAktif()` bernilai false).
- `supabaseBrowser()` hanya membungkus `auth.getUser` dan `storage`, dan langsung mengembalikan mock bila cookie lokal ada. Pembungkus itu tidak punya `linkIdentity` atau `signInWithOAuth`.
- Semua tabel memakai RLS `auth.uid()`. Cron memakai service role dan tidak bergantung pada sesi.
- Belum ada `supabase/config.toml`. Setelan Auth diatur lewat dashboard Supabase.

## Goals / Non-Goals

**Goals:**
- Menautkan pengguna anonim ke Google tanpa mengganti `user_id`.
- Membuka akun lama di perangkat lain.
- Tidak mengubah `browser.ts`, mock, RLS, atau alur kunjungan pertama.

**Non-Goals:**
- Menggabungkan dua `user_id`.
- Menyediakan provider selain Google.

## Decisions

### 1. Hanya Google, tanpa email OTP
SMTP bawaan Supabase di paket gratis hanya mengirim sedikit email per jam, sehingga login email tidak bisa diandalkan saat demo atau dipakai banyak pengguna. Persona (Mas Andi, HP Android) pasti punya akun Google. OAuth client Google gratis.
*Alternatif:* email OTP dengan SMTP sendiri. Ditolak karena butuh layanan SMTP tambahan dan konfigurasi domain.

### 2. Tautkan dengan `linkIdentity`, bukan membuat akun baru
`supabase.auth.linkIdentity({ provider: "google" })` menempelkan identitas Google ke pengguna anonim yang sedang aktif. `user_id` tetap sama dan `is_anonymous` menjadi false, sehingga RLS dan semua baris lama langsung berlaku tanpa migrasi.
*Alternatif:* `signInWithOAuth` lalu memindahkan `user_id` di semua tabel. Ditolak karena butuh service role, berisiko kehilangan data, dan menyentuh setiap tabel.

### 3. OAuth dimulai dari Server Action
Dua Server Action di `app/atur/aksi-akun.ts`, yaitu `tautkanGoogle()` dan `masukGoogle()`, memanggil `linkIdentity` / `signInWithOAuth` pada client dari `supabaseServer()`, lalu `redirect(data.url)`. `@supabase/ssr` menyimpan PKCE code verifier lewat `cookies.setAll`, dan cookie bisa ditulis dari Server Action.
*Alternatif:* memanggil dari browser. Ditolak karena `supabaseBrowser()` mengembalikan pembungkus terbatas dan mock. Menambah metode auth di sana memperbesar permukaan fallback yang rumit.

### 4. Route `/auth/callback`
`GET /auth/callback?code=...&next=/atur` memanggil `exchangeCodeForSession(code)` lalu redirect ke `next`, yang hanya boleh berupa path relatif yang diawali `/` (mencegah open redirect). Bila ada `error`/`error_code` di query atau penukaran gagal, route redirect ke `/atur?akun=gagal`. Bila `error_code=identity_already_exists`, route redirect ke `/atur?akun=sudah-dipakai`. Kartu akun membaca `searchParams.akun` dan menampilkan pesan spec yang sesuai.
`proxy.ts` tidak perlu diubah. Saat callback dibuka, sesi anonim sudah ada sehingga proxy tidak membuat sesi baru.

### 5. Status akun dari klaim sesi
Fungsi `statusAkun()` di `lib/data.ts` mengembalikan `null` bila `supabaseAktif()` bernilai false. Selain itu, fungsi ini membaca `getClaims()` dan mengembalikan `{ anonim: claims.is_anonymous === true, email: claims.email ?? null }`. Kartu disembunyikan bila hasilnya `null`.

### 6. Konfirmasi masuk di client
`components/panel-akun.tsx` adalah client component kecil. Tombol "Masuk dengan Google" menampilkan konfirmasi di dalam kartu itu sendiri (state `useState`, tanpa modal, karena belum ada komponen dialog di proyek). Form `action={masukGoogle}` baru dikirim setelah "Lanjut masuk", sedangkan "Batal" menutup konfirmasi.

## Risks / Trade-offs

- [Manual linking atau provider Google belum aktif di dashboard] → `linkIdentity` mengembalikan error lalu pengguna melihat "Gagal menautkan akun. Coba lagi.". Task deploy mencantumkan setelan yang wajib diisi pemilik proyek.
- [Data anonim di perangkat baru tertinggal saat masuk ke akun lama] → konfirmasi eksplisit sebelum masuk. Penggabungan data di luar cakupan.
- [Redirect URL beda antara lokal, preview Vercel, dan production] → daftarkan `http://localhost:3000/auth/callback` dan domain production. Preview Vercel tidak didukung kecuali ditambahkan dengan wildcard.
- [Cookie `sameSite: none` di iframe AI Studio] → OAuth Google menolak dibuka di iframe. Penautan hanya didukung di tab browser biasa atau PWA terpasang.
- [Pengguna anonim lama menumpuk] → di luar cakupan, sama seperti sekarang.

## Migration Plan

Tidak ada migrasi skema. Langkah deploy:
1. Pemilik proyek membuat OAuth client "Web application" di Google Cloud dengan redirect URI `https://<project>.supabase.co/auth/v1/callback`.
2. Di Supabase → Authentication: aktifkan Google (isi client ID/secret), aktifkan *Allow manual linking*, dan tambahkan `<domain>/auth/callback` ke Redirect URLs.
3. Deploy kode.

Rollback: sembunyikan kartu (revert commit). Akun yang sudah tertaut tetap valid karena `user_id` tidak berubah.
