# Proposal

## Why

Masukan tim setelah uji coba: label di form Pekerjaan tidak seragam (huruf kecil/besar, "(Rp)", "sparepart"), nomor HP dan nominal rupiah mudah salah ketik, dan kotak ringkasan beranda terlalu padat sehingga angka keuntungan bersih tidak menonjol. Change ini merapikan form dan beranda supaya lebih mudah dibaca teknisi di HP.

## What Changes

**Form Pekerjaan (baru dan ubah)**
- Label diseragamkan: "Nama Pelanggan", "Nomor Telepon", "Perangkat", "Kerusakan", "Tarif Jasa", "Harga Spare Part", "Jadwal Pengambilan".
- Nomor Telepon punya pilihan kode negara dengan bendera. Tahap ini hanya 🇮🇩 +62 (Indonesia); daftar disiapkan agar negara lain bisa ditambah nanti.
- Perangkat menjadi dropdown jenis perangkat umum dengan pilihan "Lainnya" yang membuka isian bebas.
- Tarif Jasa dan Harga Spare Part memakai isian rupiah: ada awalan "Rp", titik ribuan otomatis, dan akhiran ",00" (ketik 200000 → tampil Rp 200.000,00). Nilai tetap disimpan sebagai integer rupiah.
- "Janji selesai" diganti "Jadwal Pengambilan", termasuk lencana di daftar/detail dan teks peringatan beranda.
- Bagian tanda terima ditata ulang: judul "Tanda Terima" tanpa "(opsional)", label "Merek & Tipe", "Nomor Seri/IMEI", "Kelengkapan Unit", "Kondisi Fisik Awal", "Foto Kondisi Unit", dan tombol foto dengan pratinjau.
- Semua teks UI "sparepart" ditulis "spare part". Nilai kategori yang tersimpan tetap "Sparepart"; hanya labelnya yang tampil "Spare Part".

**Beranda**
- Kotak paling atas tidak lagi memuat "Belum dibayar pelanggan" dan "sedang dikerjakan".
- Kotak atas menjadi kartu saldo bergaya bank digital: "Keuntungan Bersih" besar dengan tombol sembunyikan/tampilkan nominal, baris Uang Masuk dan Uang Keluar, serta untung dari pekerjaan. Tombol Foto Struk dan Catat Suara tetap.
- Kartu baru "Belum Dibayar Pelanggan" (gaya sama dengan kartu Progres Pekerjaan): total sisa tagihan, jumlah pekerjaan, dan maksimal 3 pekerjaan dengan sisa terbesar, masing-masing menuju detail pekerjaan.

## Capabilities

### New Capabilities
- (tidak ada)

### Modified Capabilities
- `pekerjaan-servis`: label form, nomor telepon berkode negara, dropdown perangkat, isian rupiah, Jadwal Pengambilan.
- `tanda-terima-servis`: label dan tata letak bagian tanda terima.
- `beranda-peringatan`: kartu saldo keuntungan bersih, kartu Belum Dibayar Pelanggan, teks peringatan jadwal pengambilan.

## Cakupan fitur dan prioritas

- KF: KF-10 (pekerjaan servis), KF-11 (tanda terima/nota), beranda (KF-15 dasbor untung). Prioritas: **Nilai plus** (perbaikan UX hasil uji coba, tidak mengubah alur inti agen).
- Tidak menyentuh agen AI, jadi aturan otonomi Yakin/Ragu/Berisiko tidak berubah.

## Out of scope

- Kode negara selain +62 (hanya struktur daftar yang disiapkan).
- Mengganti nilai kategori "Sparepart" di database, aturan agen, atau prompt AI.
- Isian rupiah di form lain (pembayaran, ongkos cek, catat transaksi).
- Perubahan skema database.

## Impact

- `app/pekerjaan/baru/page.tsx`, `components/aksi-pekerjaan.tsx` (form ubah), `components/isian-tanda-terima.tsx`, `app/pekerjaan/page.tsx`, `app/pekerjaan/[id]/page.tsx`, `app/page.tsx`, `lib/domain/pekerjaan.ts`, `lib/domain/form-pekerjaan.ts`, komponen yang menampilkan kategori dan teks "sparepart".
- Tanpa dependensi baru dan tanpa migrasi.
