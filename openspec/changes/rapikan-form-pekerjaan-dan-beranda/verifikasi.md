# Verifikasi: rapikan-form-pekerjaan-dan-beranda

Tanggal: 16 Des 2026. Lingkungan: `npm run dev` dengan data contoh (mock lokal), viewport 375px, 768px, 1280px.

Otomatis: `npm run lint`, `npm run typecheck`, `npm test` (90 test), `openspec validate --all --strict` lolos.

| Scenario | Cara cek | Hasil |
|---|---|---|
| Label baru tampil | Buka Pekerjaan Baru | Nama Pelanggan, Nomor Telepon, Perangkat, Kerusakan, Tarif Jasa, Harga Spare Part, Jadwal Pengambilan tampil |
| Kategori spare part | Test `labelKategori`; riwayat data contoh | "Sparepart" tampil "Spare Part" |
| Ketik nomor dengan awalan 0 | Isi 081234567890, simpan | Tersimpan "+6281234567890"; test `nomorWa` → 6281234567890 |
| Nomor kosong | Test `normalNomor("")` | null |
| Pilih dari daftar | Pilih TV, simpan | Detail "Servis TV Pak Tes" |
| Pilih Lainnya | Pilih Lainnya, ketik "Speaker Aktif" | FormData `perangkat` = "Speaker Aktif" |
| Lainnya kosong | Zod `perangkat` min(1) | "Perangkat wajib diisi" (aturan lama, tidak berubah) |
| Format otomatis | Ketik 200000 / 1250000 | Tampil "Rp 200.000,00" / "Rp 1.250.000,00"; tersimpan 200000 |
| Isian dikosongkan | Input tersembunyi bernilai 0 saat kosong | Harga spare part 0 |
| Lencana jadwal | Daftar/detail pekerjaan | "Jadwal ambil <tanggal>" |
| Jadwal sebelum tanggal masuk | Test `tolakJanji` | "Jadwal pengambilan tidak boleh sebelum tanggal masuk" |
| Label tanda terima | Form baru dan form Edit | Judul "Tanda Terima" tanpa "(opsional)", label baru tampil |
| Pratinjau foto | Kode `URL.createObjectURL` pada pilihan file | Belum diuji dengan kamera nyata (lihat catatan) |
| Tanda terima kosong | Simpan tanpa isian tanda terima | Pekerjaan tersimpan |
| Saldo tampil / Rugi | Beranda data contoh | "Rugi Bersih" -Rp330.000, Uang Masuk Rp375.000, Uang Keluar Rp705.000 |
| Sembunyikan nominal | Tekan mata, muat ulang | Semua nominal kartu "Rp •••••"; tetap tersembunyi setelah muat ulang |
| Ada piutang | Beranda data contoh | Kartu Rp360.000, "2 pekerjaan menunggu pembayaran", Kulkas Rp300.000 lalu Kipas Rp60.000 |
| Tidak ada piutang | Beranda tanpa data | Kartu tidak tampil |
| Lewat jadwal | Beranda data contoh + test | "Servis TV Bu Rina lewat jadwal pengambilan 2 hari (14 Des 2026)." |

Catatan:
- Bendera memakai SVG, bukan emoji, karena Windows tidak menampilkan emoji bendera.
- Label hasil tanda terima (teks WA dan panel detail) ikut diseragamkan ke "Merek & Tipe", "Nomor Seri/IMEI", "Kelengkapan Unit", "Kondisi Fisik Awal". Baris "Perkiraan selesai" di teks tanda terima dipertahankan sesuai spec tambah-janji-selesai.
- Pratinjau foto belum diuji dengan unggah berkas nyata di browser otomatis.
