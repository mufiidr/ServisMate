# Verifikasi

Tanggal: 22 Desember 2026. Uji layar memakai server Supabase **tiruan** di komputer lokal (auth dan tabel di memori), bukan proyek Supabase sungguhan. Task 4.1 tetap terbuka.

| Scenario | Bukti | Hasil |
|---|---|---|
| Kunjungan pertama | 360×800, `/pekerjaan` → `/masuk`; hanya tiga pilihan yang bisa difokus, masing-masing 44 px; 0 akun dibuat | Lolos |
| Coba tanpa akun, tombol ditekan dua kali | Tombol "Memproses…" nonaktif; 1 akun tamu dibuat; header dan menu tampil lagi | Lolos |
| Tamu baru tanpa catatan / popup setelah ada catatan | Beranda kosong tanpa ajakan; setelah 1 pekerjaan, banner dan popup tampil | Lolos |
| Tamu membuat akun | Pekerjaan tamu tetap ada setelah menjadi "andi_servis" | Lolos |
| Keluar | `/masuk` tampil, cookie sesi kosong, tombol kembali tidak membuka data, tidak ada tamu baru | Lolos |
| Password salah, username dipakai, kembali | Pesan sesuai spec, username tetap terisi, password kosong | Lolos |
| Masuk di HP baru | Beranda dengan data akun, tanpa ajakan, tanpa tamu baru | Lolos |
| Akun dibuat tetapi gagal masuk otomatis | Form "Masuk" dengan "Akun sudah dibuat. Silakan masuk."; masuk berikutnya berhasil | Lolos |
| Data pengguna lain tidak terlihat | Akun kedua di browser yang sama tidak melihat pekerjaan akun pertama (RLS sungguhan tidak diuji di sini) | Lolos sebagian |
| Identitas di menu desktop | "Tamu / Buat akun"; nama panjang terpotong, lebar menu tetap 256 px | Lolos |
| Gangguan, pengguna bersesi | Tidak diarahkan ke `/masuk`, cookie tetap ada, pulih sendiri setelah ±30 detik | Lolos |
| Mencatat saat gangguan | Setelah perbaikan QA: "Gagal menyimpan pekerjaan. Coba lagi.", sesi tetap ada; ±30 detik kemudian penyimpanan berhasil, 1 pekerjaan di server | Lolos |
| Gangguan, pengunjung baru | "Gagal memulai. Coba lagi.", tanpa cookie cadangan | Lolos |
| API tanpa sesi | `/api/chatbot` → 401 dengan pesan spec; `/api/cron/mingguan` tidak terblokir gerbang | Lolos |
| Mode penyimpanan lokal | Hanya "Coba Tanpa Akun"; Beranda tampil | Lolos |

## Bug yang ditemukan dan diperbaiki

1. Header dan menu tetap tersembunyi setelah masuk, karena Next menyimpan layar masuk di DOM dengan `display: none`. Selektor CSS kini mengabaikan layar yang tersembunyi.
2. Setelah Supabase sempat gagal, `Date.now()` dibaca saat prerender dan memunculkan galat Next. Pengecekan dipindahkan setelah penanda IO.
3. (QA) Gangguan saat membaca sesi dianggap "tanpa sesi", sehingga "Buat akun" atau "Coba Tanpa Akun" bisa menimpa sesi tamu dan catatannya tak terjangkau. Kini aksi menolak dengan pesan gagal; test untuk 503, 429, dan jaringan putus.
4. (QA) Cookie sesi ikut terhapus pada 429. Kini cookie asli diteruskan; test di `proxy.test.ts`.
5. (QA) Saat gangguan, catatan disimpan ke memori dengan id bersama, sehingga bisa hilang atau terlihat pengguna lain. Kini penulisan ditolak; test di `lib/supabase/server.test.ts`.

## Belum diverifikasi

- Proyek Supabase sungguhan (task 4.1), termasuk RLS, batas akun tamu per IP, dan tautan konfirmasi email.
- Foto profil di menu samping, serta scenario "Identitas gagal dimuat" dan "Batal keluar" di layar.

## QA

Putaran 1: NEEDS WORK (temuan 3–5 di atas). Putaran 2: READY untuk merge kode, 22 Desember 2026. Sisa celah 429 di browser (`lib/supabase/browser.ts`) ditutup sesudahnya dengan test tersendiri dan belum ditinjau ulang QA.
