# Verifikasi: optimasi-chatbot-ai

Tanggal: 19 Des 2026. Lingkungan: `npm run dev` lokal (mock store + data contoh), viewport HP 375×812.

**Batasan:** tidak ada `GEMINI_API_KEY` di lingkungan lokal, jadi Gemini sungguhan tidak dipanggil.
- Jalur streaming di klien diuji dengan respons stream tiruan, yaitu `window.fetch` diganti sementara di browser.
- Jalur fallback model diuji dengan unit test memakai pemanggil tiruan.

## Pemeriksaan otomatis

| Cek | Hasil |
|---|---|
| `npm run lint` | lolos, 0 peringatan |
| `npm run typecheck` | lolos |
| `npm test` | 100 test lolos (baru: 4 di `ringkasan.test.ts`, 6 di `gemini.test.ts`) |
| `openspec validate --all --strict` | 9/9 lolos |
| `grep "gemini-4-hydrogen\|interactions.create" app lib components` | kosong |
| `grep "panel-analisis\|api/analisis" app components lib` | kosong |
| Secret di diff | tidak ada |

## Scenario spec `asisten-ai`

| Scenario | Bukti | Status |
|---|---|---|
| Keuntungan bersih sama dengan Beranda | Unit test: `ringkasKeuangan().labaKas` = `hitungRingkasanKeuntungan().labaKas` (rumus Beranda). Data contoh: Beranda -Rp330.000 = laporan -Rp330.000. Jawaban AI sungguhan **belum** diuji (butuh API key). | sebagian |
| Transaksi menunggu konfirmasi tidak dihitung | Unit test: draf keluar Rp85.000 dan draf masuk Rp50.000 tidak ikut total. | ✅ |
| Pemasukan draf tidak masuk laporan | Unit test di atas. Data contoh di browser: laporan Desember menampilkan pemasukan Rp375.000, sama dengan Uang Masuk Beranda. | ✅ |
| Data besar tetap diringkas | Unit test: 500 pekerjaan + 2.000 transaksi menghasilkan setiap daftar ≤ 10, total dari seluruh data, dan JSON < 20.000 karakter. | ✅ |
| Pertanyaan tentang pekerjaan aktif | Unit test: pekerjaan aktif masuk konteks, urut dari yang paling lama. Jawaban AI belum diuji. | sebagian |
| Teks muncul sebelum jawaban selesai | Browser (stream tiruan 3 potongan, jeda 700 ms): setelah potongan 1 teks sudah tampil, indikator memuat sudah hilang, dan teks lengkap belum ada. Setelah selesai, satu balasan lengkap. | ✅ |
| Koneksi putus di tengah jawaban | Browser (stream tiruan yang `error()` setelah potongan 1): teks parsial tetap ada, alert "Jawaban terputus. Kirim ulang pertanyaanmu.", tombol kembali aktif. | ✅ |
| Model utama sibuk | Unit test `cobaBerurutan`: model a 429 → jawaban dari model b. | ✅ |
| Semua model lambat | Unit test: sisa < 3 detik → `AI_LAMBAT`. Route memetakannya ke 504 "Asisten AI sedang lambat merespons. Coba lagi sebentar lagi." | ✅ |
| API key belum diisi | Browser: `POST /api/chatbot` → 501 JSON. Panel menampilkan "Fitur AI belum aktif. Isi GEMINI_API_KEY di pengaturan Secrets terlebih dahulu." Juga diuji dengan data contoh terisi (konteks dihitung tanpa error server). | ✅ |
| Kuota semua model habis | Unit test: semua 429 → `AI_SIBUK`. Route memetakannya ke 429 "Kuota AI sedang penuh atau server sibuk. Coba beberapa saat lagi." | ✅ |
| Data pengguna lain tidak terbaca | Tidak berubah: data diambil lewat `lib/data.ts` (`denganPengguna`, RLS). Tidak diuji ulang di change ini. | tidak diuji ulang |
| Pertanyaan tidak mengubah data | Secara konstruksi: route chatbot tidak punya jalur tulis dan tidak memberi tools ke model. | ✅ (inspeksi kode) |

## Lain-lain

- Narasi KUR tanpa API key → alert "Fitur AI belum aktif…" (sama seperti sebelumnya).
- Log server dev: tidak ada error.
- Console browser: hanya log `501 (Not Implemented)` dari request uji yang disengaja; tidak ada `console.error` dari aplikasi.

## Belum diverifikasi (perlu API key / deploy)

- Jawaban Gemini sungguhan mengalir di HP, dan angka keuntungan di jawaban sama dengan Beranda (task 3.3).
- Kecepatan potongan pertama di Vercel dan perilaku stream di balik proxy Vercel.
