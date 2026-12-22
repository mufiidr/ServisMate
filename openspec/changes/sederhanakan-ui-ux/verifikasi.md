# Verifikasi sederhanakan-ui-ux

Tanggal: 22 Des 2026. Lingkungan: `npm run dev` lokal (penyimpanan mock di memori, tanpa `.env.local`), data dari "Isi Data Contoh".

## Otomatis

- `npm test`: 193 test lolos (20 berkas). Test baru: `lib/aksi.test.ts` (pelunasan dan isi ulang data) dan `lib/domain/beranda.test.ts` (untung bulanan dan daftar tindakan). Tambahan di `chatbot-tools.test.ts`: nama kategori di layar dan angka untung bulan ini.
- `npm run lint` dan `npm run typecheck`: bersih.
- `npx @fission-ai/openspec validate sederhanakan-ui-ux --strict`: valid.
- Tidak ada secret atau `console.error` baru di diff.

## Manual di browser

| Alur | Layar | Hasil |
|---|---|---|
| Isi data contoh saat kosong | 360×800 | "Isi Data Contoh" langsung mengisi tanpa konfirmasi |
| Isi ulang data contoh | 360×800 | Muncul "Data tidak bisa dikembalikan." "Batal" menutup konfirmasi, "Ya, Hapus Semua" menghasilkan "Data contoh terisi." |
| Kartu saldo | 360×800 | "Untung Servis Bulan Ini Rp365.000", Uang Masuk Rp375.000, Uang Keluar Rp705.000. Tombol mata menyembunyikan ketiganya |
| Perlu Ditindak | 360×800 | 3 baris + "Lihat semua (6)". Pak Joko muncul sekali, tombol "Ingatkan via WA" tetap ada |
| Tandai Lunas, klik QRIS dua kali | 360×800 | "Terima Rp300.000 lewat", lalu satu pemasukan "Otomatis · QRIS" Rp300.000 di detail dan Riwayat |
| Pekerjaan | 360×800 | Aktif: "Belum dibayar pelanggan Rp360.000". Selesai: hanya Lunas dan Batal. Kartu tanpa Edit/Hapus |
| Riwayat, utang | 360×800 | "Total utang ke toko Rp300.000". "Tandai Sudah Dibayar" di rincian mengubah lencana menjadi "Utang · lunas 22 Des 2026" |
| Laporan | 360×800 | Satu tombol membuka "Unduh Excel/CSV" (berkas CSV benar) dan "Laporan untuk Pinjaman" |
| Edit dan Hapus transaksi | 360×800 | Tersembunyi saat tertutup, tampil setelah transaksi dibuka |
| Tombol chatbot | 360×800, 390×844, 768×1024, 1280×800 | Di header HP tanpa menimpa tagline atau akun; di desktop kanan bawah |
| Menu | 360×800 | Kelima label utuh, tanpa geser samping |
| Target sentuh | 360×800 dan 390×844 | Tidak ada kontrol di bawah 44 px di Beranda, Pekerjaan, Riwayat, Pengaturan, Catat, dan detail pekerjaan |

Console browser: hanya kegagalan WebSocket hot-reload milik dev server, tidak ada error dari aplikasi.

## Temuan QA putaran pertama

Status awal NEEDS WORK. Yang diperbaiki: kategori mentah di pesan dan Langkah Asisten, filter kategori chatbot dengan nama di layar, angka untung seluruh waktu berlabel "bulan ini" di chatbot, pemilih metode yang bisa tertinggal terbuka, target sentuh logo dan jendela chatbot, serta sisa istilah di prompt cepat dan prompt laporan.

## Uji tambahan setelah perbaikan (360×800)

- Chatbot terbuka dari tombol header; semua tombol di jendelanya 44 px. Tombol akun tetap bisa ditekan.
- "Tandai Lunas" membuka pemilih metode; "Batal" menutupnya dan mengembalikan "Tandai Lunas".
- Logo header 44 px.
- Tombol ulang dan chip prompt sesudah obrolan hanya diperiksa lewat kode.

Status QA putaran kedua: READY.

## Belum diverifikasi

- Jawaban Gemini langsung (chatbot, struk, ringkasan laporan): tidak ada kunci API di lingkungan ini.
- Supabase asli: test dan uji browser memakai mock di memori.
- `transaksiPekerjaan` mengabaikan error query sehingga DP bisa dianggap Rp0. Perilaku ini sudah ada sebelum change ini dan tidak diubah di sini.
