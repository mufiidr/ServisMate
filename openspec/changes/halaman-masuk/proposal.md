# Proposal

## Why

Akun tamu saat ini dibuat otomatis begitu halaman dibuka. Akibatnya bot, link preview, dan setiap kunjungan dari browser baru meninggalkan akun kosong di Supabase, dan akun itu ikut dihitung sebagai pengguna aktif bulanan. Teknisi yang sudah punya akun juga langsung menjadi tamu di HP baru, lalu harus mencari form masuk di halaman Akun. Catatan yang telanjur dibuat sebagai tamu tidak ikut pindah saat ia masuk.

## What Changes

- Perangkat tanpa sesi melihat layar masuk di `/masuk` dengan pilihan "Coba Tanpa Akun", "Masuk", dan "Daftar".
- Akun tamu baru dibuat setelah "Coba Tanpa Akun" ditekan, bukan saat halaman dibuka.
- "Daftar" di layar masuk langsung membuat akun, tanpa melewati akun tamu.
- Setelah keluar, pengguna kembali ke layar masuk dan tidak ada akun tamu baru yang dibuat.
- Banner dan popup ajakan buat akun baru tampil setelah tamu punya catatan.
- Menu samping desktop menampilkan siapa yang sedang memakai aplikasi: foto atau inisial dengan nama bagi pemilik akun, atau "Tamu" dengan ajakan "Buat akun".
- Tamu dan pengguna yang sesinya masih ada langsung ke halaman yang dibuka, tanpa melihat layar ini.
- **BREAKING** (perilaku): kunjungan pertama tidak lagi langsung membuka Beranda.

KF yang dicakup: tidak ada kode KF khusus. Change ini mendukung keandalan data akun, seperti `tautkan-akun-opsional` dan `profil-pengguna`.

Prioritas: **Nilai plus**. Usulan nomor urut di `docs/roadmap.md`: 24.

### Out of scope

- Menghapus akun tamu lama yang sudah ada di Supabase.
- Memindahkan catatan tamu ke akun yang sudah ada.
- Login Google, OTP, dan reset password mandiri.
- Kembali ke halaman yang semula dibuka setelah masuk. Semua pilihan menuju Beranda.
- Perubahan form Pekerjaan Baru.

### Aturan otonomi

Change ini tidak menyentuh agen AI. Aturan Yakin/Ragu/Berisiko tidak berubah.

## Capabilities

### New Capabilities

Tidak ada.

### Modified Capabilities

- `sesi-dan-navigasi`: sesi tamu dibuat atas pilihan pengguna, dan layar masuk untuk perangkat tanpa sesi.
- `akun-pengguna`: daftar dan masuk dari layar masuk, identitas akun di menu desktop, waktu tampil ajakan buat akun, dan tujuan setelah keluar.

## Impact

- **Kode:** `proxy.ts`, `lib/supabase/server.ts`, `lib/supabase/browser.ts`, `app/atur/aksi-akun.ts`, `app/page.tsx`, `components/panel-akun.tsx`, `components/nav-bawah.tsx`, `app/layout.tsx`, `app/globals.css`, dan halaman baru `app/masuk/page.tsx`.
- **Database:** tidak ada migrasi. Tidak ada dependensi baru.
- **Pengguna lama:** sesi tamu dan akun yang ada tetap berlaku.
- **Spec lain:** delta ini menimpa requirement di `bangun-mvp-servismate` dan `tautkan-akun-opsional` yang belum di-archive, jadi keduanya harus di-archive lebih dulu.
