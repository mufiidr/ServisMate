# Arsitektur AI Chatbot ServisMate

Dokumen ini menjelaskan cara kerja **Asisten AI** (chatbot) ServisMate: komponen, alur data, lokasi rumus, model Gemini, penanganan error, dan batasannya. Perilakunya dikontrak oleh spec `asisten-ai` (change `optimasi-chatbot-ai`).

> **Prinsip utama:** semua angka dihitung oleh **kode server** di `lib/domain/`. Gemini **tidak menghitung**. Gemini hanya menerima ringkasan angka yang sudah jadi, lalu menyusunnya menjadi jawaban dalam Bahasa Indonesia.

---

## 1. Gambaran besar

```
┌──────────────────────── Browser (PWA) ────────────────────────┐
│  components/chatbot-ai.tsx                                    │
│  panel chat → kirim pesan + 12 riwayat → baca jawaban         │
│  yang MENGALIR (stream) dan tampilkan bertahap                │
└───────────────────────────────┬───────────────────────────────┘
                                │ POST /api/chatbot (JSON)
┌───────────────────────────────▼───────────────────────────────┐
│  Server Vercel: app/api/chatbot/route.ts   (maxDuration 60 s) │
│                                                               │
│  1. Validasi input (Zod)                                      │
│  2. Ambil data usaha dari Supabase    ── lib/data.ts          │
│  3. Susun KONTEKS RINGKAS             ── lib/domain/ringkasan │
│  4. aliranGemini(): model utama → cadangan                    │
│     (25 s untuk menunggu potongan     ── lib/agent/gemini.ts  │
│      jawaban pertama)                                         │
│  5a. Gagal sebelum jawaban → JSON { error } + status HTTP     │
│  5b. Berhasil → text/plain yang mengalir                      │
└───────────────┬───────────────────────────────┬───────────────┘
        ┌───────▼────────┐              ┌───────▼────────┐
        │   Supabase     │              │  Gemini API    │
        │ (data usaha)   │              │ (@google/genai)│
        └────────────────┘              └────────────────┘
```

| Lapisan | Tanggung jawab | File |
|---|---|---|
| UI | Panel chat, prompt cepat, tampilan bertahap, pesan error | [components/chatbot-ai.tsx](../components/chatbot-ai.tsx), dipasang global di [app/layout.tsx](../app/layout.tsx) |
| API | Validasi, ambil data, susun konteks, alirkan jawaban | [app/api/chatbot/route.ts](../app/api/chatbot/route.ts) |
| Data | Query Supabase per pengguna (RLS) | [lib/data.ts](../lib/data.ts) |
| Ringkasan | Angka ringkasan dan daftar terbatas untuk AI | [lib/domain/ringkasan.ts](../lib/domain/ringkasan.ts) |
| Rumus dasar | Untung, tagihan, piutang, peringatan, uang pribadi, utang | [lib/domain/pekerjaan.ts](../lib/domain/pekerjaan.ts), [lib/domain/uang.ts](../lib/domain/uang.ts), [lib/domain/utang.ts](../lib/domain/utang.ts) |
| Gemini | Daftar model, fallback, batas waktu, deteksi error (dipakai agen, chatbot, laporan) | [lib/agent/gemini.ts](../lib/agent/gemini.ts) |

---

## 2. Workflow satu pesan

```
Pengguna mengetik / klik prompt cepat
   │
   ▼
[Klien] kirimPesan()
   • riwayat = 12 pesan terakhir, halaman = path aktif
   • tampilkan "Menganalisis seluruh data usaha…"
   │  POST /api/chatbot { pesan, halaman, riwayat }
   ▼
[Server] Validasi Zod ── gagal → 400
   │
   ▼
Ambil 5 sumber data PARALEL (Promise.allSettled)
   semuaPekerjaan · transaksiRingkas (SEMUA transaksi, kolom ringan)
   semuaStok · pertanyaanMenunggu · pemakaianStok
   • satu tabel gagal → dianggap [] (chatbot tetap jalan)
   │
   ▼
konteksAsisten()  → ringkasan angka + daftar terbatas (lihat bagian 4)
   │
   ▼
aliranGemini() — jatah 25 detik untuk menunggu potongan pertama
   GEMINI_MODEL          || "gemini-3.5-flash-lite"
   GEMINI_FALLBACK_MODEL || "gemini-3.5-flash"
   • sibuk / kuota habis / timeout → model berikutnya
   • sisa waktu < 3 detik → berhenti (AI_LAMBAT)
   • API key salah → berhenti tanpa mencoba model lain
   │
   ├─ gagal sebelum potongan pertama → JSON { error } (bagian 6)
   │
   ▼
Potongan pertama tiba → timer dilepas → Response text/plain mengalir
   │
   ▼
[Klien] reader.read() berulang
   • potongan pertama: indikator memuat hilang, balasan asisten dibuat
   • potongan berikutnya: ditempel ke balasan yang sama
   • aliran putus: teks dipertahankan + "Jawaban terputus. Kirim ulang pertanyaanmu."
```

Fallback antar model hanya bisa terjadi **sebelum** potongan pertama. Setelah jawaban mulai mengalir, error diteruskan ke klien lewat `controller.error()`.

---

## 3. Di mana rumus disimpan

Semua rumus ada di **`lib/domain/`**. Ini kode TypeScript murni yang diuji Vitest. **Satu fungsi ringkasan, `ringkasKeuangan`, dipakai Asisten AI dan ekspor laporan**, dan dibangun dari rumus yang sama dengan Beranda. Karena itu angka di ketiganya selalu sama.

Aturan umum: transaksi dengan `menunggu_konfirmasi = true` (draf agen) **tidak dihitung**.

| Angka | Rumus | Fungsi dan file |
|---|---|---|
| `pemasukan` | Σ transaksi `masuk` final | `ringkasKeuangan` → `hitungRingkasanKeuntungan` · [ringkasan.ts](../lib/domain/ringkasan.ts), [pekerjaan.ts](../lib/domain/pekerjaan.ts) |
| `pengeluaranUsaha` | Σ `keluar` final **selain** "Ambil Pribadi" | `pengeluaranUsaha` · [uang.ts](../lib/domain/uang.ts) |
| `labaKas` (Keuntungan Bersih Beranda) | pemasukan − pengeluaran usaha | `hitungRingkasanKeuntungan` |
| `diambilPribadi` | Σ `keluar` final berkategori "Ambil Pribadi" | `diambilPribadi` · [uang.ts](../lib/domain/uang.ts) |
| `utangKeToko` | Σ `keluar` bertempo, belum lunas, final | `totalUtang` · [utang.ts](../lib/domain/utang.ts) |
| `piutang` | Σ `max(sisaTagihan, 0)` pekerjaan berstatus `selesai` | `ringkasKeuangan` + `sisaTagihan` |
| `untungPekerjaan` | Σ untung semua pekerjaan | `hitungRingkasanKeuntungan` |
| Tagihan per pekerjaan | tarif_jasa + harga_sparepart | `totalTagihan` · [pekerjaan.ts](../lib/domain/pekerjaan.ts) |
| Sisa tagihan | tagihan − Σ `masuk` final yang dikaitkan ke pekerjaan (DP, cicilan, pelunasan) | `sisaTagihan`, `sudahDibayar` |
| Untung per pekerjaan | tagihan − pengeluaran terkait − modal stok terpakai (qty × harga_beli) | `untungPekerjaan`, `pengeluaranPekerjaan`, `modalStokPekerjaan` |
| Peringatan | lihat tabel di bawah | `hitungPeringatan` · [pekerjaan.ts](../lib/domain/pekerjaan.ts) |

`ringkasKeuangan({ ..., bulan: "YYYY-MM" })` hanya menyaring **arus kas** (pemasukan, pengeluaran, laba, pribadi) ke bulan itu. Piutang, utang, dan untung pekerjaan tetap dihitung dari seluruh transaksi.

**Isi `hitungPeringatan`:**

| Jenis | Kapan muncul |
|---|---|
| Piutang | Pekerjaan `selesai` ≥ 3 hari dan sisa tagihan > 0 |
| Belum diambil | Pekerjaan `selesai` ≥ 30 hari |
| Lewat jadwal pengambilan | Status aktif dan `janji_selesai` < hari ini |
| Margin tipis | Ada pengeluaran, dan untung < 20% dari tagihan (atau rugi) |
| Tren spare part | Belanja Sparepart 7 hari terakhir naik ≥ 30% dibanding 7 hari sebelumnya |
| Utang lama | Utang ke toko tertua ≥ 14 hari |

---

## 4. Data yang dikirim ke Gemini (`konteksAsisten`)

Ukurannya tetap kecil berapa pun banyaknya data. Total angka dihitung dari **seluruh** data, tetapi daftar rinci dibatasi (`BATAS_KONTEKS` di [ringkasan.ts](../lib/domain/ringkasan.ts)).

```jsonc
{
  "tanggal_hari_ini": "2026-12-19",
  "keuangan_seluruh_waktu": { "pemasukan": 0, "pengeluaranUsaha": 0, "labaKas": 0, "diambilPribadi": 0,
                              "utangKeToko": 0, "piutang": 0, "untungPekerjaan": 0 },
  "keuangan_bulan_ini":     { /* sama, arus kas bulan ini saja */ },
  "jumlah_pekerjaan": { "total": 0, "sedang_dikerjakan": 0, "siap_diambil_belum_dibayar": 0, "lunas": 0, "batal": 0 },
  "pekerjaan_aktif":   [ /* maks 10, yang paling lama masuk dulu */ ],
  "piutang_terbesar":  [ /* maks 5 */ ],
  "margin_terendah":   [ /* maks 5, hanya pekerjaan yang punya biaya */ ],
  "belanja_per_kategori_bulan_ini": { "Sparepart": 0 },
  "stok_menipis":      [ /* maks 10, qty_sisa ≤ 2 */ ],
  "jumlah_jenis_stok": 0,
  "peringatan":        [ /* maks 10 kalimat */ ],
  "pertanyaan_agen_menunggu": 0
}
```

Setiap entri pekerjaan hanya berisi pelanggan, perangkat, kerusakan, status, tagihan, sisa_tagihan, untung, tanggal_masuk, dan jadwal_pengambilan.

Unit test memastikan 500 pekerjaan + 2.000 transaksi tetap menghasilkan konteks di bawah 20.000 karakter.

**Instruksi sistem** (`INSTRUKSI` di route) meminta Gemini untuk:
1. Memakai Bahasa Indonesia sehari-hari, format Rupiah (Rp150.000).
2. Memakai angka ringkasan apa adanya, tanpa menghitung ulang. "Keuntungan bersih" = `keuangan_seluruh_waktu.labaKas`.
3. Berterus terang bila detail tidak ada di ringkasan, dan menyarankan halaman Pekerjaan atau Riwayat.
4. Tidak menganggap "Ambil Pribadi" sebagai biaya usaha.
5. Menjelaskan bahwa ia hanya bisa membaca data bila diminta mencatat, mengubah, atau menghapus.
6. Memakai markdown ringan, 4–6 poin.

---

## 5. Model dan konfigurasi

| Variabel lingkungan | Dipakai untuk | Bawaan bila kosong |
|---|---|---|
| `GEMINI_API_KEY` | Kunci API (hanya di server) | wajib; tanpa ini chatbot dan laporan membalas 501 |
| `GEMINI_MODEL` | Model utama (agen, chatbot, laporan) | `gemini-3.5-flash-lite` |
| `GEMINI_FALLBACK_MODEL` | Model cadangan | `gemini-3.5-flash` |

**Batas waktu:**

| Batas | Nilai | Keterangan |
|---|---|---|
| `maxDuration` chatbot | 60 detik | Ruang untuk jawaban panjang yang sedang mengalir |
| `JATAH_MS` chatbot | 25 detik | Waktu maksimal sampai potongan jawaban pertama tiba, untuk semua model |
| `SISA_MINIMUM_MS` | 3 detik | Model berikutnya tidak dicoba bila sisa waktu di bawah ini |
| Laporan | 25 detik | `teksGemini`, `maxDuration` 30 |

---

## 6. Penanganan error chatbot

| Status | Penyebab | Pesan ke pengguna |
|---|---|---|
| 400 | Input tidak valid / terlalu panjang | "Pesan tidak valid atau terlalu panjang." |
| 501 | `GEMINI_API_KEY` belum diisi | "Fitur AI belum aktif. Isi GEMINI_API_KEY di pengaturan Secrets terlebih dahulu." |
| 403 | API key ditolak Google | "GEMINI_API_KEY tidak valid. Periksa kembali kunci di pengaturan Secrets." |
| 429 | Semua model sibuk / kuota habis | "Kuota AI sedang penuh atau server sibuk. Coba beberapa saat lagi." |
| 504 | Tidak ada potongan jawaban dalam 25 detik | "Asisten AI sedang lambat merespons. Coba lagi sebentar lagi." |
| 500 | Error lain (dicatat di log server) | "Gagal menghubungi Asisten AI. Coba lagi sebentar lagi." |
| — | Aliran putus di tengah jawaban | Teks dipertahankan + "Jawaban terputus. Kirim ulang pertanyaanmu." |

Bila respons bukan `text/plain` dan tidak berisi `error` (misalnya platform memutus request), klien menampilkan pesan cadangan dengan kode HTTP.

---

## 7. Keamanan dan batasan desain

- **API key hanya di server.** Browser hanya memanggil `/api/chatbot`.
- **Data per pengguna.** Query di `lib/data.ts` memakai sesi Supabase pengguna (RLS).
- **Chatbot hanya membaca.** Tidak ada tool yang mengubah data. Pencatatan transaksi hanya lewat agen di `/api/agen`, yang menegakkan aturan otonomi Yakin/Ragu/Berisiko.
- **Riwayat tidak disimpan di server.** Percakapan hanya hidup di state React.
- **Service worker** (`public/sw.js`) mengabaikan request non-GET, jadi stream tidak dibungkus cache.

---

## 8. Fitur AI lain

| Fitur | Route | Pola | Pemanggilan Gemini |
|---|---|---|---|
| **Chatbot** | `/api/chatbot` | Konteks ringkas, jawaban mengalir | `aliranGemini` |
| Agen pencatat | `/api/agen` | Loop agen + function calling (8 tools, maks 8 putaran); server menegakkan aturan otonomi | `buatGemini` |
| Narasi laporan KUR | `/api/laporan` | Sekali panggil, angka dari `ringkasKeuangan` di panel | `teksGemini` |

Ketiganya memakai `cobaBerurutan` di [lib/agent/gemini.ts](../lib/agent/gemini.ts), sehingga daftar model, fallback, dan deteksi error sama.

---

## 9. Batasan yang diketahui dan langkah lanjut

- AI hanya melihat daftar terpenting. Pertanyaan tentang transaksi lama yang spesifik dijawab dengan saran membuka Riwayat. **Langkah lanjut:** tools baca-saja (`cari_pekerjaan`, `cari_transaksi`) agar detail diambil saat ditanya.
- Fallback antar model tidak bisa terjadi di tengah jawaban.
- Belum ada logging durasi/model dan rate limit per pengguna.
- Loop agen pencatat belum memakai jatah waktu bersama.
