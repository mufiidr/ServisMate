# Verifikasi tambah-janji-selesai

Tanggal: 15 Des 2026 · Lingkungan: `npm run dev` lokal (mode Supabase mock), viewport 360×800, data dari "Isi Data Contoh". Branch ditumpuk di atas `feat/tambah-utang-toko`.

## Otomatis

- `npm test`: 76 test lolos. Test baru:
  - "Servis TV LED Bu Rina lewat janji 2 hari (janji 13 Des 2026)."
  - Janji hari ini dan pekerjaan Siap Diambil tidak diperingatkan.
  - "Kulkas Pak Budi belum diambil 30 hari." muncul tepat setelah piutang pekerjaan yang sama, dan 10 hari tidak diperingatkan.
  - Validasi janji: string kosong → null, format salah ditolak, dan "Janji selesai tidak boleh sebelum tanggal masuk".
  - Pengingat ambil dengan Rp300.000 ke wa.me/6281234567890, dan tanpa nominal bila tidak ada tagihan.
  - Tanda terima dengan dan tanpa "Perkiraan selesai".
- `npm run typecheck` dan `npm run lint`: bersih.
- `npx @fission-ai/openspec validate tambah-janji-selesai --strict`: lolos.

## Manual di viewport HP

| Scenario | Langkah | Hasil |
|---|---|---|
| Data contoh | Isi Data Contoh → Beranda | "Servis TV Bu Rina lewat janji 2 hari (janji 13 Des 2026)." dan "Kipas Angin Pak Joko belum diambil 30 hari." dengan tombol "Ingatkan via WA" setinggi 44 px |
| Isi pesan pengingat | Tautan tombol WA | wa.me/6281200000006, memuat "Halo Pak Joko", "sudah selesai sejak 15 Nov 2026", "Rp60.000" |
| Janji sebelum tanggal masuk | Pekerjaan baru dengan janji 10 Des 2026 | Ditolak: "Janji selesai tidak boleh sebelum tanggal masuk" |
| Simpan janji selesai | Pekerjaan baru Mesin Cuci Pak Dodi, janji 18 Des 2026 | Detail dan daftar menampilkan "Janji 18 Des 2026" |
| Tanda terima dengan janji | Tautan "Kirim Tanda Terima" | Memuat "Perkiraan selesai: 18 Des 2026" |
| Ubah janji | Form Edit: 14 Des (ditolak), lalu 20 Des | Galat yang sama, lalu "Janji 20 Des 2026" |
| Janji hilang setelah Siap Diambil | TV Bu Rina → Tandai Siap Diambil | Teks janji hilang di detail, peringatan janji hilang di Beranda |
| Tanpa no. HP | Kosongkan no. HP Kipas Pak Joko | Peringatan tetap tampil, tombol "Ingatkan via WA" hilang |

Console browser: tidak ada error dari aplikasi. Isian `min={hariIni()}` sempat memicu error prerender Next.js ("unstable value `new Date()` in a Client Component"), jadi atribut itu dihapus. Server tetap menolak janji sebelum tanggal masuk.

## Catatan

- Masalah lama yang bukan dari change ini: setelah aksi form "Pekerjaan Baru" gagal, isian yang tidak terkontrol (nama pelanggan, no. HP, janji) ikut kosong karena React 19 me-reset form.
- Data contoh: status TV Bu Rina diubah dari Diterima ke Dikerjakan (masuk 4 hari lalu, janji 2 hari lalu), dan ada pekerjaan baru Kipas Angin Pak Joko yang Siap Diambil 30 hari lalu. Ini menambah Rp60.000 ke "Belum dibayar pelanggan" dan satu peringatan piutang.

## Belum diverifikasi

- Migrasi `20261219000000_janji_selesai.sql` belum dijalankan ke Postgres (Docker tidak berjalan), jadi constraint `jobs_janji_setelah_masuk` belum teruji. Task 1.1 tetap terbuka.
