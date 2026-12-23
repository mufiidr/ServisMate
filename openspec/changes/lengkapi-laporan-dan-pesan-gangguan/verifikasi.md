# Verifikasi

Tanggal: 2026-12-23. Uji layar memakai server Supabase tiruan (bukan Supabase sungguhan) di 360×800, kecuali disebut lain.

| Scenario | Bukti |
|---|---|
| Lebih dari 200 transaksi | `lib/data.test.ts`; layar: 250 pemasukan Rp10.000 → kartu Tunai dan laporan Rp2.500.000 |
| Menampilkan sisanya | Layar: 100 → 200 baris, tersisa "50 lagi" |
| Mencari catatan lama | Layar: "Jaya" menemukan transaksi ke-250 |
| Pencarian tanpa hasil | Layar: "xyz" |
| Layanan gangguan saat mencatat | Layar: teks tetap ada saat gagal. Penyebab gagal di uji ini adalah asisten yang belum aktif, karena uji tidak memakai kunci Gemini |
| Cari pelanggan, pekerjaan di filter lain | `lib/domain/cari.test.ts`; layar: "andi" di Aktif → "Cari di semua pekerjaan" → Servis HP Andi |
| Jadwal ambil di layar sempit | Layar: tiap informasi satu baris |
| Gangguan di Beranda dan detail pekerjaan | `lib/data.test.ts`; layar: Beranda, Pekerjaan, detail, Riwayat, Catat, Pengaturan, Akun; pulih setelah layanan kembali |
| Pekerjaan sudah dihapus | Layar: id yang tidak ada dan alamat salah |
| Internet kembali | Build produksi: dengan server dimatikan, service worker menyajikan halaman offline di `/riwayat`. Terpisah: halaman offline di alamat `/riwayat` menerima event `online` buatan, lalu memuat ulang menjadi Riwayat |
| Lebih dari 1.000 transaksi mingguan | `lib/data.test.ts`: 1.500 transaksi dari dua pengguna |

Belum diuji: Supabase sungguhan dan HP asli.

## Perbaikan setelah QA

- Tabel pendukung (stok, pemakaian, kategori, aturan, garansi) yang gagal dibaca kini memicu layar gangguan. Tabel yang belum dimigrasi tetap dianggap kosong. Bukti: `lib/data.test.ts`.
- Pemakaian stok dibaca lengkap di atas 1.000 baris. Bukti: `lib/data.test.ts`.
- Tidak diubah: tombol aksi tetap menyegarkan halaman walau gagal, karena beberapa aksi bisa tersimpan sebagian (misalnya batal dengan ongkos cek). Saat gangguan total, layar gangguan menggantikan pesan gagalnya.
- Asisten membalas "Layanan sedang gangguan" saat gangguan, dan mengingatkan untuk mengecek Riwayat bila koneksi putus setelah mengirim.
