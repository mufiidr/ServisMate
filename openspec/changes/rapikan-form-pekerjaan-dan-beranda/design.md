# Design

## Context

Form pekerjaan ada di dua tempat: `app/pekerjaan/baru/page.tsx` (baru) dan `components/aksi-pekerjaan.tsx` (ubah), keduanya memakai `components/isian-tanda-terima.tsx` dan divalidasi `lib/domain/form-pekerjaan.ts` (Zod, `z.coerce.number` untuk rupiah). Kartu atas beranda adalah `Hero` di `app/page.tsx`, memakai `hitungRingkasanKeuntungan`. Kategori "Sparepart" adalah nilai data yang dipakai aturan agen, data contoh, dan hitungan tren (`lib/domain/pekerjaan.ts`). Tidak ada perubahan skema.

## Goals / Non-Goals

**Goals:**
- Satu komponen isian rupiah dan satu komponen nomor telepon yang dipakai form baru dan ubah.
- Server tetap menerima angka integer dan nomor yang sudah dinormalisasi; validasi Zod tetap jadi gerbang.

**Non-Goals:**
- Mengganti nilai kategori tersimpan "Sparepart" atau nama kolom `harga_sparepart`/`janji_selesai` di database dan kode.

## Decisions

1. **Isian rupiah = input tampilan + input tersembunyi.** Komponen `IsianRupiah` menampilkan `<input inputMode="numeric">` berformat `toLocaleString("id-ID")` dengan awalan "Rp" dan akhiran ",00" sebagai teks statis di dalam bingkai input, lalu mengirim angka murni lewat `<input type="hidden" name=...>`. Alternatif mengetik ",00" langsung di nilai input ditolak karena kursor melompat dan angka desimal bisa ikut terkirim. Uang tetap integer rupiah.
2. **Nomor telepon dinormalisasi di server.** Komponen `IsianTelepon` berisi `<select name="kode_negara">` dari konstanta `KODE_NEGARA = [{ kode: "+62", bendera: "🇮🇩", nama: "Indonesia" }]` dan input nomor lokal. Fungsi murni `gabungNomor(kode, lokal)` di `lib/domain/pesan-pelanggan.ts` membuang non-digit dan awalan 0, menghasilkan `+62…` atau null; dipanggil di server action sebelum Zod. Fungsi `pisahNomor(noHp)` memecah nomor lama ("0812…", "62812…", "+62812…") untuk nilai awal form ubah. `nomorWa` yang ada sudah menangani "+62…", jadi tautan WA tidak berubah.
3. **Perangkat = select + teks "Lainnya".** Konstanta `JENIS_PERANGKAT` di `lib/domain/pekerjaan.ts`. Form mengirim satu field `perangkat` (nilai pilihan, atau isi teks bila "Lainnya") sehingga skema Zod dan kolom tidak berubah. Saran tarif tetap memakai nilai ini.
4. **Label kategori lewat satu fungsi.** `labelKategori(k)` di `lib/domain/uang.ts` memetakan "Sparepart" → "Spare Part"; dipakai di semua tempat yang menampilkan kategori (riwayat, opsi select kategori dengan `value` tetap "Sparepart", ekspor laporan). Teks UI statis "sparepart" diganti langsung.
5. **Kartu saldo beranda.** `Hero` menjadi kartu saldo: label + tombol mata, angka besar, lalu dua sel "Uang Masuk" (ikon panah naik, hijau) dan "Uang Keluar" (panah turun, merah muda), lalu baris "Untung dari pekerjaan". Tombol mata adalah komponen client kecil yang menyimpan pilihan di `localStorage` (dibungkus try/catch; tanpa storage tetap tampil) dan menyetel atribut `data-sembunyi` pada kartu; nominal disembunyikan lewat CSS agar server component tidak perlu menjadi client.
6. **Kartu "Belum Dibayar Pelanggan".** Komponen server baru memakai `sisaTagihan` yang sudah ada; di mobile tampil tepat di bawah kartu saldo, di desktop di kolom kanan di atas Progres Pekerjaan. Gaya kartu sama dengan `GrafikStatus`.
7. **Tanda terima.** `fieldset` diganti `section` dengan judul `judul-bagian` "Tanda Terima" dan garis pemisah, isian dua kolom mulai `sm`, foto memakai label bergaya tombol + `URL.createObjectURL` untuk pratinjau.

## Risks / Trade-offs

- [Teks "sparepart" dari AI (nota, analisis, chatbot) masih bisa muncul] → di luar cakupan; prompt agen tidak diubah.
- [Data lama nomor telepon tanpa +62] → `pisahNomor` dan `nomorWa` menangani format lama; tidak perlu migrasi.
- [Akhiran ",00" tidak lazim untuk rupiah bulat] → diminta pengguna; hanya tampilan, tidak memengaruhi nilai.
