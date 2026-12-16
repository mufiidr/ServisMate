# Design

## Context

- Kategori pengeluaran bawaan adalah konstanta `KATEGORI_KELUAR` di `lib/domain/uang.ts`, dipakai oleh form, validasi `app/actions.ts`, dan enum `ArgsSimpan.kategori` di `lib/agent/skema.ts`.
- Kategori kustom pengguna tersimpan di tabel `categories`. Kategori bawaan tidak bergantung pada tabel itu.
- `putuskan(fakta)` di `lib/domain/otonomi.ts` mengembalikan `ragu` bila `jumlahKandidat !== 1`, sehingga transaksi tanpa pekerjaan dari chat selalu ditanyakan.
- `simpan` di `lib/agent/agen.ts` menghitung fakta dari data server (kandidat, aturan toko, duplikat) lalu memanggil `putuskan`.
- Total pengeluaran dihitung terpisah di `app/api/cron/mingguan/route.ts`, `components/panel-ekspor-laporan.tsx` (yang juga mengirim angka ke `app/api/laporan/route.ts`), dan `app/api/analisis/route.ts`.

## Goals / Non-Goals

**Goals:**
- Satu fungsi `pengeluaranUsaha` yang dipakai semua laporan, agar definisi "biaya usaha" tidak tersebar.
- Aturan otonomi tetap diputuskan server dari fakta.

**Non-Goals:**
- Tidak ada perubahan skema tabel.
- Tidak ada tool agen baru.

## Decisions

### 1. Kategori bawaan, bukan kolom baru
Tambah `"Ambil Pribadi"` di akhir `KATEGORI_KELUAR` dan konstanta `KATEGORI_PRIBADI = "Ambil Pribadi"`. Helper:
```ts
export const bukanPribadi = (t: { kategori: string }) => t.kategori !== KATEGORI_PRIBADI;
export function pengeluaranUsaha(tx) { /* keluar, bukan pribadi, bukan menunggu konfirmasi */ }
export function diambilPribadi(tx) { /* keluar, pribadi, bukan menunggu konfirmasi */ }
```
- **Alasan:** kategori sudah menjadi cara teknisi memilah pengeluaran. Kolom `pribadi boolean` akan menduplikasi informasi kategori.
- **Alternatif ditolak:** tipe transaksi ketiga (`tipe = 'pribadi'`). Mengubah check constraint dan setiap filter `tipe === 'keluar'` tanpa manfaat tambahan.
- Bila sudah ada kategori kustom bernama "Ambil Pribadi" milik pengguna, daftar kategori menghapus duplikat (sudah memakai `Set` di `panel-atur.tsx`).
- Peringatan tren biaya hanya membaca kategori "Sparepart", jadi tidak terpengaruh.

### 2. Validasi server
Di aksi simpan dan edit transaksi: bila `kategori === KATEGORI_PRIBADI` dan `job_id` terisi, tolak dengan "Ambil pribadi tidak bisa dikaitkan ke pekerjaan". Kategori pribadi untuk tipe `masuk` juga ditolak oleh daftar kategori yang sudah dipisah per tipe.

### 3. Aturan otonomi
`FaktaOtonomi` mendapat `pribadi: boolean`. Urutan di `putuskan`:
1. duplikat atau nominal besar → `berisiko` (tidak berubah)
2. `pribadi && sumber === 'chat'` → `yakin`
3. `pribadi && sumber === 'foto'` → `ragu`
4. aturan lama

Di `simpan`: `pribadi = kategori === KATEGORI_PRIBADI` (kategori final setelah aturan toko). Bila pribadi, `kandidat` dikosongkan sebelum simpan dan `job_id` selalu null. Langkah jejak agen menambahkan "Dicatat sebagai uang pribadi, tidak dikaitkan ke pekerjaan".
- **Catatan:** aturan toko (`category_rules`) bisa membuat kategori menjadi "Ambil Pribadi" untuk struk toko tertentu (mis. minimarket). Untuk foto tetap `ragu`, sesuai proposal.

### 4. Instruksi sistem agen
Tambahkan ke `INSTRUKSI_SISTEM`: gunakan kategori "Ambil Pribadi" bila teknisi menyebut uang untuk keperluan sendiri (makan, bensin pribadi, belanja rumah, kebutuhan keluarga), dan jangan isi `kandidat_job_ids`. Enum `ArgsSimpan.kategori` otomatis ikut karena berasal dari `KATEGORI_KELUAR`.

### 5. Laporan
- Cron mingguan: `pengeluaran = pengeluaranUsaha(...)`, kolom `ringkas` menambah "diambil pribadi Rp…". Tidak ada kolom tabel baru: angka pribadi hanya ada di teks ringkas.
- Ekspor dan Laporan Modal: kirim `pengeluaran` usaha dan `pribadi` terpisah. Skema Zod `app/api/laporan/route.ts` mendapat `pribadi: z.number().min(0).default(0)`, dan prompt laporan menyebutnya sebagai pengambilan pribadi pemilik, bukan biaya.
- Analisis AI: data yang dikirim ke model memisahkan pengeluaran usaha dan pribadi.

## Risks / Trade-offs

- [Model salah menebak "Ambil Pribadi" untuk belanja usaha lewat chat, lalu tersimpan otomatis] → Pesan konfirmasi selalu menyebut kategori, dan transaksi bisa diedit di Riwayat. Nominal ≥ Rp1.000.000 tetap Berisiko.
- [Data lama yang dicatat sebagai "Operasional" untuk keperluan pribadi] → Tidak dimigrasi. Teknisi bisa mengubah kategorinya lewat edit transaksi.

## Migration Plan

Tidak ada migrasi skema. Deploy kode saja. Rollback: transaksi berkategori "Ambil Pribadi" tetap tersimpan sebagai pengeluaran biasa dengan nama kategori tersebut.
