# Design

## Context

Lihat proposal.md untuk alasan. Kondisi kode yang membentuk rancangan ini:

- `hitungPeringatan` dipakai Beranda dan konteks chatbot (`lib/domain/ringkasan.ts`), jadi hasilnya tidak boleh diubah hanya demi tampilan Beranda.
- `ringkasKeuangan({ bulan })` sudah menghitung uang masuk dan keluar per bulan, tetapi `untungPekerjaan` di dalamnya tetap dari seluruh waktu.
- `majukanStatus` menyimpan pelunasan tanpa metode, sehingga tampil sebagai "Tunai".
- `resetDanIsiDataContoh` menghapus tujuh tabel dan mengabaikan hasil setiap penghapusan.
- `openspec/specs/` masih kosong. Requirement yang diubah berasal dari change yang belum di-archive.

## Goals / Non-Goals

**Goals:** memakai komponen dan fungsi yang ada, tanpa migrasi, dependensi baru, atau perubahan URL.

**Non-Goals:** merapikan komponen yang tidak tersentuh, atau mengganti nama variabel, tabel, dan tool internal ("tempo", "agen", "atur").

## Decisions

1. **Untung bulan ini mengikuti tanggal selesai.** Fungsi domain baru `untungServisBulan` menjumlahkan `untungPekerjaan` untuk pekerjaan `selesai` dan `dibayar` yang `tanggal_selesai`-nya di bulan itu. Alternatif "uang masuk − uang keluar" ditolak karena pembelian untuk pekerjaan yang belum dibayar tampil sebagai rugi. Pekerjaan batal tidak dihitung karena tidak punya tanggal selesai. Uang masuk dan keluar memakai `ringkasKeuangan({ bulan })`.
2. **Penggabungan peringatan terpisah dari perhitungannya.** Fungsi domain baru `daftarTindakan` menerima hasil `hitungPeringatan`, mengurutkan jenisnya, lalu menyisakan satu baris per `jobId`. Baris menyimpan penanda "belum diambil" agar tombol WA tidak hilang. Dengan begitu chatbot tetap menerima semua peringatan.
3. **"Lihat semua" memakai elemen `<details>`** seperti baris transaksi, sehingga Beranda tetap Server Component.
4. **Metode bayar divalidasi server.** `majukanStatus` menerima metode opsional dengan skema metode yang ada. Bila sisa tagihan lebih dari Rp0 dan metode kosong, aksi ditolak sebelum status berubah. Tiap pilihan metode langsung menyimpan, jadi hanya ada satu ketukan tambahan. Kunci optimistik pada status lama dipertahankan.
5. **Reset berhenti pada kegagalan pertama.** Setiap penghapusan diperiksa sebelum lanjut. Fungsi database transaksional tidak dibuat karena membutuhkan migrasi untuk fitur demo; pesan gagal menyebut bahwa sebagian data mungkin sudah terhapus.
6. **Tombol chatbot tetap satu komponen.** Di HP, tombolnya diposisikan tetap di area header di sebelah kiri tombol akun, dalam pembungkus selebar kolom aplikasi. Di desktop letaknya tetap di kanan bawah. Memindahkan komponen ke dalam header ditolak karena `z-index` header akan menaruh jendela chat di bawah navigasi.
7. **Filter Pekerjaan memakai URL `?filter=`** seperti Riwayat, sehingga bisa dibagikan dan bekerja di server.
8. **Kategori lama tidak dimigrasi.** `labelKategori` memetakan "Ambil Pribadi" menjadi "Keperluan Pribadi", sama seperti "Spare Part". Instruksi chatbot diminta memakai nama tampilan. Instruksi agen pencatat tetap memakai nilai tersimpan.

## Risks / Trade-offs

- [Biaya umum seperti alat kerja tidak mengurangi "Untung Servis Bulan Ini"] → "Uang Keluar" tetap tampil di kartu yang sama, dan laporan tetap menghitung perkiraan untung usaha.
- [Angka Beranda berbeda dari "Untung" di ringkasan mingguan yang berbasis kas] → labelnya menyebut "Servis"; label ringkasan mingguan diubah menjadi "Sisa Uang".
- [Tagihan di bawah 3 hari tidak lagi tampil di Beranda] → tetap terhitung di total halaman Pekerjaan.
- [Edit transaksi butuh satu ketukan tambahan] → sebanding dengan daftar yang lebih pendek dan risiko salah tekan yang lebih kecil.
- [Langkah agen lama masih tersimpan dengan "Anda"] → dibiarkan, hanya langkah baru yang memakai "kamu".
- [Istilah "Isi Manual" dan "Toko yang Dikenali" belum diuji ke teknisi] → hanya teks, mudah diganti lagi.

## Migration Plan

Tidak ada migrasi data. Rollback cukup dengan mengembalikan commit. Archive dilakukan setelah semua change yang requirement-nya ditimpa selesai di-archive.
