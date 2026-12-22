# Tasks

## 1. Mencegah salah langkah

- [x] 1.1 `resetDanIsiDataContoh` memeriksa setiap penghapusan dan berhenti bila gagal. Verifikasi: test dengan penghapusan yang gagal tidak menambah data contoh dan mengembalikan pesan sesuai spec `data-contoh`.
- [x] 1.2 Panel Pengaturan: konfirmasi "Ya, Hapus Semua" / "Batal" bila sudah ada data, dan "Isi Data Contoh" langsung bila kosong. Verifikasi: keempat scenario "Konfirmasi isi ulang data contoh" di viewport HP.
- [x] 1.3 `majukanStatus` menerima dan memvalidasi metode bayar, lalu menyimpannya di pemasukan pelunasan. Verifikasi: test untuk QRIS, sisa Rp0, metode kosong ditolak tanpa mengubah status, dan klik ganda.
- [x] 1.4 `TombolStatus` menampilkan "Terima <sisa> lewat" dengan tiga metode dan "Batal"; halaman detail mengirim sisa tagihan. Verifikasi: scenario "Pilih metode sebelum lunas" dan "Tandai lunas" di viewport HP.
- [x] 1.5 Pindahkan tombol chatbot ke area header di HP. Verifikasi: di 360×800, 390×844, dan 768×1024 tombol tidak menimpa akun atau isi halaman; di desktop letaknya tetap.

## 2. Beranda

- [x] 2.1 Tambah `untungServisBulan` di `lib/domain/pekerjaan.ts`. Verifikasi: unit test untuk pekerjaan bulan ini, bulan lalu, masih dikerjakan, batal, dan rugi.
- [x] 2.2 Tambah `daftarTindakan` di `lib/domain/pekerjaan.ts`. Verifikasi: unit test untuk urutan, satu baris per pekerjaan, dan penanda belum diambil; test `hitungPeringatan` yang ada tetap hijau.
- [x] 2.3 Ubah kartu saldo memakai angka bulan ini dan hapus baris "Untung dari pekerjaan". Verifikasi: scenario kartu saldo, dan tombol mata tetap menyembunyikan semua nominal.
- [x] 2.4 Ganti kartu piutang, kartu utang, dan "Peringatan" dengan "Perlu Ditindak" serta "Lihat semua (<jumlah>)"; hapus komponen yang tidak terpakai. Verifikasi: dengan data contoh, Pak Joko hanya muncul sekali dan tombol WA-nya tetap ada.

## 3. Pekerjaan dan Riwayat

- [x] 3.1 Halaman Pekerjaan: filter "Aktif"/"Selesai"/"Semua", total belum dibayar, state kosong, dan kartu tanpa Edit/Hapus. Verifikasi: scenario filter, total, dan detail di viewport HP.
- [x] 3.2 `BarisTransaksi`: pindahkan aksi ke dalam rincian. Verifikasi: di Riwayat dan detail pekerjaan, Edit, Hapus, dan "Tandai Sudah Dibayar" muncul dan berfungsi setelah transaksi dibuka.
- [x] 3.3 Riwayat: satu tombol "Laporan" dan total pada filter "Utang Toko". Verifikasi: unduhan CSV, laporan pinjaman, cetak, dan scenario total Rp550.000 tetap berfungsi.

## 4. Istilah dan target sentuh

- [x] 4.1 Ganti menu, judul, dan nama halaman "Atur" menjadi "Pengaturan", termasuk label di chatbot. Verifikasi: kelima menu tampil utuh di 360 px.
- [x] 4.2 `labelKategori` memetakan "Ambil Pribadi"; pakai di semua tampilan, pesan penolakan, dan instruksi chatbot. Verifikasi: unit test label dan pesan, serta catatan lama tampil "Keperluan Pribadi".
- [x] 4.3 Ganti istilah asisten, pencatatan, dan utang di layar serta pesan error `lib/agent`. Verifikasi: scenario istilah asisten, pencatatan, dan `utang-toko`; test agen diperbarui dan hijau.
- [x] 4.4 Ganti istilah laporan, detail pekerjaan, stok, pemasangan, status, dan ringkasan mingguan. Verifikasi: scenario istilah laporan, detail pekerjaan, dan istilah lain.
- [x] 4.5 Seragamkan sapaan "kamu" di chatbot dan langkah agen, tanpa mengubah pesan pelanggan. Verifikasi: pencarian kata "Anda" di `app`, `components`, dan `lib` hanya menyisakan pesan untuk pelanggan.
- [x] 4.6 Naikkan target sentuh menjadi minimal 44 px di Beranda, Pekerjaan, Riwayat, dan Pengaturan. Verifikasi: ukur tinggi semua kontrol yang terlihat di viewport 360 px.

## 5. Integrasi dan Definition of Done

- [x] 5.1 Uji alur di viewport HP dengan data contoh: Beranda → buka tindakan → Tandai Lunas lewat QRIS → Riwayat menampilkan QRIS → Laporan. Bukti dicatat di `verifikasi.md`.
- [x] 5.2 Checklist Definition of Done (constitution §8):
  - [x] Semua scenario di delta spec terpenuhi dan dibuktikan dengan test atau bukti manual yang dicatat
  - [x] `npm run lint`, `npm run typecheck`, dan `npm test` hijau
  - [x] Logika bisnis (untung bulanan, daftar tindakan, metode pelunasan) punya unit test
  - [x] Alur utama diuji di viewport HP
  - [x] Tidak ada secret di diff dan tidak ada `console.error` baru di browser
  - [x] `npx @fission-ai/openspec validate sederhanakan-ui-ux --strict` lolos
  - [x] Teks UI berbahasa Indonesia dan konsisten

## Workflow follow-up

- Archive setelah qa-reality-checker memberi status READY dan setelah semua change lain yang belum di-archive selesai di-archive, karena delta ini menimpa requirement mereka.
