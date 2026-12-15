# Bukti Verifikasi

Tanggal: 15 Des 2026. Lingkungan: mode lokal (tanpa `.env`, data mock), viewport 375×812, `npm run dev`.

## Perintah

| Perintah | Hasil |
|---|---|
| `npm run lint` | bersih |
| `npm run typecheck` | bersih |
| `npm test` | 4 file, 50 test lulus |
| `npx @fission-ai/openspec validate perkuat-alur-servis-teknisi --strict` | valid (info: archive menunggu `bangun-mvp-servismate`) |

## Migrasi (task 1.1)

Keempat migrasi dijalankan berurutan di PGlite (Postgres via WASM) dengan stub skema `auth` dan `storage`:

- Nama constraint lama memang `jobs_status_check` dan setelah migrasi hanya ada satu constraint status dengan enam nilai.
- Insert tanpa status → `diterima`, `harga_sparepart` = 0.
- `harga_sparepart = -1` dan status `hilang` ditolak. Status `batal` diterima.
- RLS `jobs` tetap aktif.

Belum diuji di Supabase sungguhan (Docker tidak berjalan saat verifikasi).

## Uji manual di viewport HP

| Scenario | Hasil |
|---|---|
| Data contoh: beranda "Belum dibayar Rp300.000", "2 sedang dikerjakan", peringatan piutang, margin (teks "tagihan"), tren 40% | sesuai |
| Daftar pekerjaan menampilkan Diterima, Siap Diambil, Menunggu Sparepart, Lunas, Batal | sesuai |
| Diterima → Mulai Kerjakan → Tunggu Sparepart → Lanjut Kerjakan → Tandai Siap Diambil → Tandai Lunas | sesuai |
| Catat Cepat: pilihan pekerjaan tanpa AC (Lunas) dan Rice Cooker (Batal), TV (Menunggu Sparepart) ada | sesuai |
| Detail: "Jasa Rp150.000", "Sparepart Rp120.000", "Total tagihan Rp270.000", "Untung Rp185.000" | sesuai |
| Tandai Lunas diklik dua kali → satu pemasukan +Rp270.000 | sesuai |
| Nota: "Jasa servis: Rp150.000", "Sparepart: Rp120.000", "Total Tagihan: Rp270.000", tanpa Rp85.000 dan nama toko | sesuai |
| Nota pekerjaan Dikerjakan: "Nota tersedia setelah pekerjaan siap diambil." | sesuai |
| Batal ongkos -Rp10.000 → "Ongkos cek tidak boleh negatif"; batal Rp50.000 → +Rp50.000, total tagihan Rp50.000, tombol status hilang | sesuai |
| Pekerjaan baru → status "Diterima", sparepart Rp0, "Belum ada data penerimaan." | sesuai |
| Tanpa no. HP → "Kirim Tanda Terima" nonaktif + "Isi no. HP pelanggan untuk mengirim tanda terima."; batal Rp0 → tanpa pemasukan | sesuai |
| Tanda terima WA → `wa.me/6281200000001` berisi "Tanda Terima Servis", merek, IMEI, kelengkapan, kondisi | sesuai |
| Foto perangkat diunggah lewat form ubah → tampil di bagian Tanda Terima | sesuai |
| Unggah foto gagal (fetch diblokir) → pekerjaan tersimpan + "Foto perangkat gagal diunggah. Data pekerjaan tetap tersimpan, coba lampirkan lagi." | sesuai |
| Konsol browser dan log server | tidak ada error baru |

## Belum terverifikasi

- Agen mencocokkan struk ke pekerjaan Menunggu Sparepart dalam alur nyata (butuh kunci Gemini). Logikanya diuji di `lib/agent/agen.test.ts`.
- Penolakan path foto milik uid lain dibuktikan lewat unit test `pathFotoValid` dan kode server, belum lewat request sungguhan.
- Signed URL Supabase Storage sungguhan (mode lokal memakai `/api/struk`).
