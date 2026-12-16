# Proposal

## Why

ServisMate sudah menghitung untung per pekerjaan, tetapi modelnya belum mengikuti cara kerja bengkel servis yang sebenarnya, sehingga masih terasa seperti "pembukuan + daftar pekerjaan". Ada tiga celah:

1. **Harga sparepart ke pelanggan tidak dicatat.** Untung dihitung `tarif jasa − pengeluaran`, padahal teknisi menagih jasa **ditambah** sparepart (biasanya dengan markup). Akibatnya pekerjaan yang sebenarnya untung terlihat rugi, dan peringatan margin keliru. Nota WhatsApp juga menampilkan harga **modal** sparepart ke pelanggan, sementara totalnya hanya jasa.
2. **Tidak ada tanda terima saat barang masuk.** Teknisi tidak punya catatan kelengkapan dan kondisi awal perangkat, padahal ini sumber sengketa paling umum ("dulu tidak lecet", "charger-nya mana?").
3. **Status hanya Dikerjakan → Selesai → Dibayar.** Tahap nyata di bengkel (barang diterima, menunggu sparepart, batal / tidak bisa diperbaiki) tidak bisa dicatat, padahal tahap menunggu sparepart justru saat struk sparepart paling sering masuk.

Ketiganya memperkuat nilai jual utama (P5, untung per pekerjaan yang akurat) dan membuat ServisMate jelas berbeda dari aplikasi pembukuan umum di mata juri.

## What Changes

- **Harga sparepart ke pelanggan:** pekerjaan mendapat kolom "Harga sparepart ke pelanggan". Total tagihan = tarif jasa + harga sparepart. Untung = total tagihan − pengeluaran terkait. Saat ditandai lunas, pemasukan yang dicatat adalah total tagihan.
- **Nota WhatsApp diperbaiki:** nota menampilkan jasa dan sparepart sebagai harga jual. Harga modal tidak pernah tampil di nota.
- **Tanda terima servis:** saat membuat pekerjaan, teknisi bisa mengisi merek/tipe, nomor seri/IMEI, kelengkapan, kondisi awal, dan foto perangkat. Teknisi bisa membuka tanda terima di WhatsApp untuk dikirim ke pelanggan (teknisi yang menekan kirim, sesuai P2).
- **Status servis lengkap:** Diterima → Dikerjakan ⇄ Menunggu Sparepart → Siap Diambil → Lunas, ditambah Batal (dengan ongkos cek opsional) dari status mana pun sebelum Lunas. Nilai `selesai` dan `dibayar` tetap dipakai di database dengan label baru "Siap Diambil" dan "Lunas". **BREAKING (perilaku):** pekerjaan baru kini dimulai di "Diterima", bukan "Dikerjakan".
- **Agen mengikuti status baru:** pekerjaan kandidat untuk mencocokkan struk mencakup Diterima, Dikerjakan, Menunggu Sparepart, dan Siap Diambil. Pekerjaan Batal dan Lunas tidak lagi menjadi kandidat.
- **Beranda mengikuti status dan tagihan baru:** angka "Belum dibayar", peringatan piutang, dan peringatan margin memakai total tagihan.

KF yang dicakup: KF pekerjaan servis dan untung per pekerjaan (perluasan dari change `bangun-mvp-servismate`), serta KF-11 Nota tagihan (bagian nota WhatsApp). Tanda terima dan status lengkap adalah perluasan alur pekerjaan servis yang belum punya kode KF di proposal teknis V4.

Prioritas: **Nilai plus**. Usulan nomor urut di `docs/roadmap.md`: setelah #11, sebelum #12.

### Out of scope

- Estimasi biaya dan persetujuan pelanggan sebelum perbaikan.
- DP atau pembayaran sebagian.
- Servis di lokasi (alamat, ongkos transport otomatis).
- Pengingat barang yang belum diambil.
- Agen yang mengisi tanda terima dari foto perangkat. Tanda terima diisi manual di change ini.
- Harga jual per item sparepart. Change ini memakai satu angka total harga sparepart per pekerjaan (lihat design.md).
- Tabel pelanggan dan riwayat perangkat.

### Aturan otonomi

Agen hanya terdampak lewat daftar pekerjaan kandidat. Aturan Yakin/Ragu/Berisiko tidak berubah: Yakin tetap berarti tepat satu kandidat, data jelas, dan ada aturan toko. Karena pekerjaan Batal dan Lunas dikeluarkan dari kandidat, jumlah kandidat bisa berkurang sehingga keputusan Yakin bisa lebih sering muncul, tetapi tetap ditentukan oleh server. Agen tidak mengirim tanda terima atau nota. Teknisi yang membuka WhatsApp dan menekan kirim.

## Capabilities

### New Capabilities

- `tanda-terima-servis`: data penerimaan perangkat (identitas, kelengkapan, kondisi awal, foto) dan tanda terima yang bisa dibagikan ke pelanggan lewat WhatsApp.
- `nota-pelanggan`: nota tagihan untuk pelanggan berisi jasa dan sparepart sebagai harga jual, tanpa harga modal.

### Modified Capabilities

- `pekerjaan-servis`: status pekerjaan diperluas (Diterima, Menunggu Sparepart, Batal, label Siap Diambil dan Lunas), harga sparepart ke pelanggan ditambahkan, untung dan pemasukan lunas memakai total tagihan, dan definisi pekerjaan aktif ditambahkan.
- `beranda-peringatan`: kartu ringkas, peringatan piutang, dan peringatan margin memakai status dan total tagihan baru.

> Prasyarat: capability `pekerjaan-servis` dan `beranda-peringatan` masih berupa delta di change `bangun-mvp-servismate` dan belum ada di `openspec/specs/`. Change tersebut harus di-archive lebih dulu sebelum change ini di-archive.

## Impact

- **Database:** migrasi baru: kolom `jobs.harga_sparepart`, kolom tanda terima (`merek_tipe`, `nomor_seri`, `kelengkapan`, `kondisi_awal`, `foto_perangkat`), check constraint status diperluas, dan default status menjadi `diterima`. Foto perangkat memakai bucket privat `struk` yang sudah ada, di folder `<uid>/perangkat/`.
- **Domain:** `lib/domain/pekerjaan.ts` (status, transisi, total tagihan, untung, peringatan) beserta test-nya.
- **Server actions:** `app/actions.ts` (`buatPekerjaan`, `majukanStatus`, `ubahPekerjaan`, aksi baru tunggu sparepart / batal).
- **Agen:** `lib/agent/repo.ts` (filter pekerjaan kandidat), deskripsi tool `cari_pekerjaan_aktif` di `lib/agent/agen.ts`.
- **UI:** `app/pekerjaan/baru`, `app/pekerjaan/[id]`, `app/pekerjaan/page.tsx`, `app/page.tsx`, `app/catat/page.tsx`, `components/tombol-status.tsx`, `components/aksi-pekerjaan.tsx`, `components/panel-nota-wa.tsx`, `components/grafik-status.tsx`, `components/umum.tsx`, komponen baru tanda terima.
- **Lainnya yang memakai `tarif_jasa` sebagai tagihan:** `app/api/cron/mingguan/route.ts`, `components/panel-ekspor-laporan.tsx`, `lib/contoh.ts`, `lib/supabase/mock.ts`.
- **Dependensi baru:** tidak ada.
