# Design

## Context

- Status pekerjaan disimpan di `jobs.status` dengan check constraint `('dikerjakan','selesai','dibayar')`. Transisi ada di `STATUS_BERIKUTNYA` (`lib/domain/pekerjaan.ts`) dan dijalankan oleh `majukanStatus` (`app/actions.ts`) dengan kunci optimistik pada status lama.
- Nilai status dipakai langsung di banyak tempat: `app/page.tsx`, `app/catat/page.tsx`, `lib/agent/repo.ts` (kandidat agen: `dikerjakan`, `selesai`), `app/api/cron/mingguan/route.ts`, `components/panel-ekspor-laporan.tsx`, `components/grafik-status.tsx`, `components/tombol-status.tsx`, `components/aksi-pekerjaan.tsx`, `components/panel-nota-wa.tsx`, `components/umum.tsx`, `lib/contoh.ts`, `lib/supabase/mock.ts`.
- `tarif_jasa` dipakai sebagai "tagihan" di untung, piutang, beranda, laporan, cron mingguan, dan pemasukan saat dibayar.
- `ubahPekerjaan` membolehkan status diubah lewat dropdown, termasuk ke `dibayar`, **tanpa** mencatat pemasukan.
- Teks nota WA disusun di dalam komponen `panel-nota-wa.tsx` dan menampilkan subtotal item pengeluaran (harga modal).
- Bucket Storage privat `struk` sudah ada dengan policy baca/unggah per folder `<uid>/...` dan menerima jpeg/png/webp ≤ 5 MB. `kompresGambar` di `lib/foto.ts` sudah tersedia.
- Change `bangun-mvp-servismate` (19/20 task) belum di-archive. Delta spec change ini memodifikasi requirement miliknya.

## Goals / Non-Goals

**Goals:**
- Satu sumber kebenaran untuk status, transisi, pekerjaan aktif, total tagihan, dan untung di `lib/domain/pekerjaan.ts`, sehingga semua halaman dan agen membaca aturan yang sama.
- Perubahan skema seminimal mungkin dan kompatibel dengan data yang sudah ada.
- Teks nota dan tanda terima disusun oleh fungsi murni yang bisa diuji unit.

**Non-Goals:**
- Tidak mengganti nilai `selesai`/`dibayar` di database (hanya label UI yang berubah).
- Tidak ada tool agen baru dan tidak ada perubahan aturan otonomi.
- Tidak ada tabel baru.

## Decisions

### 1. Nilai status: perluas, jangan ganti nama
Status di database menjadi `diterima | dikerjakan | menunggu_sparepart | selesai | dibayar | batal`. Label UI: Diterima, Dikerjakan, Menunggu Sparepart, Siap Diambil (`selesai`), Lunas (`dibayar`), Batal.
- **Alasan:** data, test, data contoh, dan kode yang memakai `selesai`/`dibayar` tetap valid. Mengganti nama nilai butuh migrasi data dan menyentuh lebih banyak berkas tanpa manfaat bagi pengguna.
- **Alternatif ditolak:** nilai baru `siap_diambil`/`lunas`. Lebih jelas dibaca, tetapi semua query dan data lama harus diubah.

Transisi di `lib/domain/pekerjaan.ts`:

| Dari | Tombol utama | Ke | Aksi lain |
|---|---|---|---|
| diterima | Mulai Kerjakan | dikerjakan | Batalkan |
| dikerjakan | Tandai Siap Diambil | selesai | Tunggu Sparepart, Batalkan |
| menunggu_sparepart | Lanjut Kerjakan | dikerjakan | Batalkan |
| selesai | Tandai Lunas | dibayar | Batalkan |
| dibayar, batal | (tidak ada) | | |

Konstanta baru `STATUS_AKTIF = ['diterima','dikerjakan','menunggu_sparepart','selesai']` dipakai oleh `lib/agent/repo.ts` dan `app/catat/page.tsx`. "Pekerjaan aktif" di kartu beranda memakai tiga status pertama saja (sesuai spec beranda), karena `selesai` sudah dihitung di "Belum dibayar".

### 2. Harga sparepart: satu angka per pekerjaan
Kolom baru `jobs.harga_sparepart bigint not null default 0 check (>= 0)`. `totalTagihan(job) = tarif_jasa + harga_sparepart`. `untungPekerjaan` memakai `totalTagihan`.
- **Alasan:** cukup untuk memperbaiki untung dan nota. Teknisi biasanya menyebut harga sparepart ke pelanggan sebagai satu angka ("sparepart 120 ribu").
- **Alternatif ditolak:** harga jual per item (`transaction_items.harga_jual` atau tabel `job_parts`). Lebih rinci, tetapi butuh UI per item dan aturan kaitan item ke pekerjaan. Bisa jadi change lanjutan.

### 3. Pemasukan saat Lunas dan Batal
- **Lunas:** satu transaksi `masuk` sebesar `totalTagihan`, kategori "Ongkos Servis", `input_method: 'sistem'`, memakai kunci optimistik yang sudah ada sehingga klik ganda aman.
- **Batal:** aksi baru `batalkanPekerjaan(jobId, ongkosCek)`. Update `status='batal', tarif_jasa=ongkosCek, harga_sparepart=0` dengan kunci `status not in ('dibayar','batal')`. Jika `ongkosCek > 0`, catat transaksi `masuk` "Ongkos Servis".
- **Alasan menimpa tarif:** untung, nota, dan laporan langsung benar tanpa cabang khusus "batal". Tarif awal hilang, tetapi tidak dipakai lagi setelah batal.
- **Alternatif ditolak:** kolom `ongkos_cek` terpisah. Semua fungsi tagihan jadi perlu cabang status.

### 4. Dropdown status di form ubah
`ubahPekerjaan` hanya menerima `diterima | dikerjakan | menunggu_sparepart | selesai`. Lunas dan Batal hanya lewat tombolnya masing-masing karena keduanya mencatat pemasukan. Ini sekaligus menutup celah lama ketika status bisa diubah ke `dibayar` tanpa pemasukan. Form ubah juga menerima `harga_sparepart` dan kolom tanda terima.

### 5. Tanda terima: kolom di `jobs`, foto di bucket `struk`
Kolom baru (semua `text` nullable, divalidasi Zod maks 200 karakter): `merek_tipe`, `nomor_seri`, `kelengkapan`, `kondisi_awal`, `foto_perangkat` (path Storage).
- Foto dikompres dengan `kompresGambar`, diunggah dari browser ke `struk/<uid>/perangkat/<uuid>.jpg` (policy unggah yang sudah ada sudah mencakup path ini), lalu path dikirim lewat field form tersembunyi. Server memvalidasi path harus diawali `<uid>/perangkat/` dan berakhiran `.jpg` sebelum menyimpan. Detail pekerjaan menampilkan foto lewat signed URL (60 menit) yang dibuat di server.
- Jika unggah gagal, form tetap dikirim tanpa foto dan menampilkan pesan dari spec.
- **Alasan:** satu tanda terima per pekerjaan, jadi kolom di `jobs` lebih sederhana daripada tabel baru. Bucket yang sudah ada menghindari policy baru.
- **Alternatif ditolak:** bucket `perangkat` terpisah. Lebih rapi, tetapi butuh migrasi bucket dan policy tambahan tanpa manfaat keamanan, karena isolasi per `<uid>` sudah ada.

### 6. Teks nota dan tanda terima sebagai fungsi murni
File baru `lib/domain/pesan-pelanggan.ts` berisi `teksNota(...)`, `teksTandaTerima(...)`, dan `nomorWa(...)` (dipindahkan dari `panel-nota-wa.tsx`). Komponen hanya merender dan membuka `https://wa.me/...`. Input `teksNota` hanya berisi nama item, bukan subtotal atau toko, sehingga harga modal tidak bisa bocor dari komponen.

### 7. Agen
Tidak ada tool baru. `cari_pekerjaan_aktif` di `lib/agent/repo.ts` memfilter `STATUS_AKTIF`. Deskripsinya di `lib/agent/agen.ts` diubah menjadi "Daftar pekerjaan servis aktif (diterima, dikerjakan, menunggu sparepart, siap diambil) …". Hasil tool menyertakan `status` agar model bisa menjelaskan alasannya, misalnya "pekerjaan ini sedang menunggu sparepart". Keputusan Yakin/Ragu/Berisiko tetap dihitung server dari jumlah kandidat seperti sekarang.

### Migrasi Supabase
File `supabase/migrations/20261216000000_alur_servis_teknisi.sql`:

```sql
alter table public.jobs drop constraint if exists jobs_status_check;
alter table public.jobs add constraint jobs_status_check
  check (status in ('diterima','dikerjakan','menunggu_sparepart','selesai','dibayar','batal'));
alter table public.jobs alter column status set default 'diterima';

alter table public.jobs
  add column if not exists harga_sparepart bigint not null default 0 check (harga_sparepart >= 0),
  add column if not exists merek_tipe text,
  add column if not exists nomor_seri text,
  add column if not exists kelengkapan text,
  add column if not exists kondisi_awal text,
  add column if not exists foto_perangkat text;
```

RLS: tidak ada tabel baru. Policy `jobs` yang sudah ada (pemilik `user_id = auth.uid()`) berlaku untuk kolom baru. Policy Storage `struk pemilik baca/unggah` sudah mencakup `<uid>/perangkat/...`.

### Dependensi
Tidak ada dependensi baru.

## Risks / Trade-offs

- [Nama constraint status bukan `jobs_status_check`] → task migrasi memeriksa nama sebenarnya lewat `pg_constraint` sebelum menjalankan migrasi. `drop ... if exists` dengan nama yang salah tidak menghapus constraint lama, sehingga insert `diterima` akan gagal dan langsung ketahuan saat test.
- [Satu angka harga sparepart kurang rinci] → diterima untuk change ini. Harga per item dicatat sebagai lanjutan di proposal (out of scope).
- [Menimpa `tarif_jasa` saat batal menghilangkan tarif awal] → tarif awal tidak dipakai setelah batal. Jika nanti dibutuhkan, tambah kolom terpisah.
- [Pekerjaan lama tanpa `harga_sparepart` dianggap Rp0] → untungnya sama dengan sebelumnya, jadi tidak ada angka lama yang berubah.
- [Mode mock (`lib/supabase/mock.ts`) dan data contoh tertinggal] → keduanya masuk task dan diuji di halaman demo.
- [Signed URL foto kedaluwarsa saat halaman terbuka lama] → cukup muat ulang halaman. Diterima untuk MVP.

## Migration Plan

1. Archive `bangun-mvp-servismate` lebih dulu (prasyarat delta spec).
2. Jalankan migrasi di Supabase lokal/proyek, lalu deploy kode. Kode lama tetap berjalan dengan skema baru karena hanya kolom yang bertambah dan constraint diperluas. Satu-satunya perbedaan: insert tanpa status akan berstatus `diterima`, dan UI lama menampilkannya tanpa label. Karena itu, deploy kode segera setelah migrasi.
3. **Rollback:** kembalikan constraint ke tiga nilai lama setelah mengubah `diterima`/`menunggu_sparepart` menjadi `dikerjakan` dan `batal` menjadi `selesai`. Kolom baru boleh dibiarkan.
