# ServisMate — Konteks Proyek

Ringkasan diskusi perencanaan untuk melanjutkan pengerjaan di Claude Code.
Simpan file ini sebagai `CLAUDE.md` di root repository agar Claude Code otomatis membacanya.

---

## 1. Lomba

- **Penyelenggara:** Google Developer Group on Campus (GDGoC) IPB University
- **Cabang:** Software Development
- **Tema wajib:** "Agentic Era: Human-AI Collaboration in the Digital Economy"
- **Syarat penting:**
  - Peserta: siswa SMA/SMK atau mahasiswa D3/D4/S1 aktif se-Indonesia
  - Tim 2–4 orang, boleh lintas sekolah/kampus/jurusan
  - Satu peserta hanya boleh di satu tim dan satu cabang
  - Karya wajib sesuai tema **dan melibatkan agen AI**
  - AI boleh dipakai sebagai alat bantu pengerjaan
  - Karya lama boleh dipakai selama belum pernah menang kompetisi

**Implikasi:** AI harus bertindak sebagai *agen* (memakai tools, mengambil keputusan, menjalankan beberapa langkah), bukan sekadar chatbot/OCR, dan harus ada kolaborasi yang jelas dengan manusia (konfirmasi, koreksi, persetujuan).

---

## 2. Keputusan Proyek

| Aspek | Keputusan |
|---|---|
| Nama | **ServisMate** |
| Tagline | *ServisMate: Rekan AI untuk Pembukuan Teknisi Servis Elektronik* |
| Ide | Pembukuan otomatis dari foto struk |
| Target pengguna | **Penyedia jasa servis elektronik** (teknisi TV, HP, kulkas, AC, dll.) |
| Nilai jual utama | **Untung per pekerjaan servis** — struk sparepart dikaitkan ke pekerjaan tertentu |
| Biaya | Hanya layanan gratis, tanpa langganan berbayar |

**Alasan memilih penyedia jasa (bukan UMKM kuliner):** lebih jarang dibuat tim lain, agen harus bernalar (struk ini milik pekerjaan mana), kolaborasi manusia–AI lebih bermakna, dan dampak ekonominya mudah dijelaskan (banyak teknisi tidak sadar sebagian pekerjaannya rugi).

**Persona contoh:**
> Mas Andi, 30 tahun, teknisi servis elektronik di Bogor. Mengerjakan 3–5 pekerjaan per minggu, membeli sparepart di toko dan marketplace. Struk tercampur di dompet, tidak tahu pekerjaan mana yang benar-benar untung setelah dipotong sparepart dan transport.

---

## 3. Tech Stack (Final)

Diputuskan memakai **JavaScript/TypeScript penuh**, tanpa Wasmer (Wasmer sempat dipertimbangkan, tapi Python di Wasmer Edge masih Beta dan menambah kerumitan CORS/dua deploy).

| Layanan | Fungsi | Paket |
|---|---|---|
| **GitHub** | Repository dan kolaborasi tim (monorepo) | Gratis |
| **Vercel** | Hosting Next.js (frontend + API Routes sebagai backend) | Hobby (gratis) |
| **Supabase** | PostgreSQL + Storage untuk foto struk | Free |
| **Google AI Studio** | API key Gemini (vision + function calling) | Free tier |
| Groq (opsional) | Model cadangan jika kuota Gemini habis | Free tier |

**Library:** Next.js, `@google/genai` (atau Vercel AI SDK), `@supabase/supabase-js`.

**Catatan limit gratis yang relevan:**
- Gemini free tier: dibatasi RPM/TPM/RPD per model (cek di AI Studio → Rate Limit). Error 429 jika habis. Pakai model Flash versi stabil untuk demo.
- Vercel Hobby: durasi function maksimal 300 detik, bandwidth 100 GB/bulan, non-komersial. Request body ke function sekitar 4,5 MB → **kompres foto di browser** atau **upload langsung ke Supabase Storage** lalu kirim URL ke API.
- Supabase Free: database 500 MB, storage 1 GB, maksimal 2 proyek aktif, **proyek dijeda setelah 1 minggu tidak aktif** → buka dashboard sebelum demo.
- API key disimpan di environment variable Vercel, **jangan di-commit** dan jangan dipanggil dari kode client.

---

## 4. Kondisi Prototipe Saat Ini

Prototipe sudah ada di **https://catatstruk.ai.studio/** (nama lama: CatatStruk). Hasil pengecekan (7 Des 2026):

**Yang sudah ada:**
- Halaman **Catat Belanja**: tab *Foto Struk* (Ambil Foto, Pilih dari Galeri, Coba Pakai Struk Contoh) dan tab *Catat Cepat* (input manual: tempat, total dengan tombol +5rb…+100rb, kategori, tanggal)
- Halaman **Riwayat**: pencarian, filter Semua / Perlu Dicek / Hari Ini / Bulan Ini
- Halaman **Ringkasan**: total pengeluaran per bulan, per kategori, "Analisa Pintar", unduh Excel/CSV
- Tanda kuning untuk angka buram, tombol "Pasang di HP" (PWA)
- Desain bersih, ramah HP, warna utama teal #0F766E

**Masalah yang ditemukan:**
1. **Tombol "Coba Pakai Struk Contoh" gagal** — muncul "Gagal membaca foto struk. Pastikan foto cukup terang…" padahal struk contoh bawaan. Kemungkinan API key/kuota/koneksi backend. Pesan error juga menyesatkan.
2. Konteksnya masih **UMKM kuliner** (Pasar Pagi, Bahan Baku, Makan & Minum, contoh "Cabai & bawang 2kg").
3. Hanya mencatat pengeluaran, belum ada pemasukan dan data pekerjaan servis.
4. Alurnya masih "foto → AI baca → cek → simpan" (lebih mirip OCR, belum agentic).
5. Riwayat/Ringkasan kosong, tidak ada data contoh untuk juri.
6. Menu header bergeser antarhalaman (tombol "Foto Struk" muncul di header hanya di Riwayat/Ringkasan).

---

## 5. Daftar Perbaikan

**Mendesak**
1. Perbaiki struk contoh yang gagal dibaca + pesan error yang membedakan "foto buram" vs "server AI sibuk".
2. Ganti konteks ke servis elektronik.

**Sesuaikan dengan servis elektronik**
3. Kategori: Sparepart, Alat Kerja, Bahan Habis Pakai (timah, pasta, solder), Transport ke Lokasi, Operasional.
4. Tempat: Toko Sparepart, Marketplace, Toko Elektronik, Bengkel Rekanan.
5. Pencatatan pemasukan (ongkos servis dari pelanggan).
6. Data pekerjaan servis: pelanggan, perangkat, kerusakan, status (dikerjakan / selesai / dibayar).
7. Kaitkan struk ke pekerjaan → tampilkan untung per pekerjaan.

**Agentic** (lihat bagian 6)
8–12. Agen menebak pekerjaan, belajar dari jawaban, deteksi duplikat, peringatan proaktif, nota tagihan.

**Kecil**
13. Tombol "Isi Data Contoh" untuk demo.
14. Samakan menu navigasi di semua halaman.
15. Uji nota tulisan tangan.
16. Ganti kartu "Belanja Hari Ini" menjadi "Pekerjaan aktif" dan "Belum dibayar".

---

## 6. Rencana Perbaikan Agar Agentic (Fokus Saat Ini)

### Langkah 1 — Data untuk agen
Tambahkan tabel: pekerjaan servis, aturan yang dipelajari (mis. "Toko Jaya Elektronik → Sparepart"), dan pertanyaan agen yang menunggu jawaban.

### Langkah 2 — Gemini function calling
Ubah dari satu panggilan "baca gambar" menjadi agen yang memanggil tools sendiri:

| Tool | Fungsi |
|---|---|
| `baca_struk` | Ekstrak toko, tanggal, item, total, tingkat keyakinan |
| `cari_pekerjaan_aktif` | Ambil pekerjaan yang sedang dikerjakan |
| `cek_aturan` | Cek apakah toko/barang pernah dikategorikan pengguna |
| `cek_duplikat` | Cari struk dengan toko, tanggal, total yang sama |
| `tanya_pengguna` | Simpan pertanyaan + pilihan jawaban |
| `simpan_transaksi` | Simpan transaksi dan kaitkan ke pekerjaan |

### Langkah 3 — Aturan otonomi (di instruksi sistem)
- **Yakin** (aturan ada, satu pekerjaan cocok) → simpan otomatis, beri tahu pengguna.
- **Ragu** (beberapa pekerjaan cocok, angka buram, toko baru) → tanya dulu.
- **Berisiko** (kemungkinan duplikat, nominal besar) → wajib konfirmasi.

### Langkah 4 — UI kartu pertanyaan agen
> 🤖 Struk **IC Power Rp85.000** dari Toko Jaya Elektronik sepertinya untuk **Servis TV Bu Rina** (karena kerusakannya di bagian power). Benar?
> [Ya, benar] [Pekerjaan lain] [Stok sparepart]

### Langkah 5 — Agen belajar
Setiap jawaban/koreksi disimpan sebagai aturan. Tampilkan: *"Oke, lain kali Toko Jaya Elektronik otomatis masuk Sparepart."*

### Langkah 6 — Deteksi struk ganda
*"Struk ini mirip dengan yang dicatat kemarin (Rp85.000, Toko Jaya). Tetap simpan?"*

### Langkah 7 — Peringatan proaktif (di beranda)
- Piutang: *"Servis kulkas Pak Budi selesai 5 hari lalu, belum dibayar Rp300.000."*
- Margin tipis: *"Servis HP Andi: sparepart Rp180.000, tarif Rp200.000, untung hanya Rp20.000."*
- Tren biaya: *"Pengeluaran sparepart minggu ini naik 40%."*

### Langkah 8 — Nota tagihan
Saat pekerjaan selesai, agen menyusun nota (sparepart terkait + ongkos jasa) → pemilik edit & setujui → kirim via tombol WhatsApp.

### Langkah 9 — Jejak kerja agen
Di tiap transaksi tampilkan langkah agen:
> ✓ Membaca struk (3 barang, total Rp85.000)
> ✓ Mengecek 4 pekerjaan aktif
> ✓ Mencocokkan ke Servis TV Bu Rina
> ? Menunggu konfirmasi Anda

### Langkah 10 — Skenario demo (2–3 menit)
1. Foto struk dari toko baru → agen bertanya.
2. Struk kedua dari toko yang sama → tersimpan otomatis (agen sudah belajar).
3. Struk yang sama lagi → agen mendeteksi duplikat.
4. Tandai pekerjaan selesai → agen menyusun nota.
5. Buka beranda → agen memberi peringatan piutang.

**Prioritas:** Wajib 1–5 dan 10 · Nilai plus 6, 7, 9 · Jika sempat 8.

---

## 7. Struktur Data (Usulan, Supabase)

| Tabel | Kolom utama |
|---|---|
| `jobs` | id, pelanggan, no_hp, perangkat, kerusakan, status, tarif_jasa, tanggal_masuk, tanggal_selesai, dibayar |
| `transactions` | id, tanggal, toko, total, kategori, tipe (masuk/keluar), job_id (nullable), receipt_id, status |
| `transaction_items` | id, transaction_id, nama_item, qty, harga |
| `receipts` | id, url_foto, hasil_ekstraksi (JSON), confidence, created_at |
| `category_rules` | id, kata_kunci/toko, kategori, job_hint, sumber |
| `agent_questions` | id, transaction_id, pertanyaan, pilihan (JSON), alasan, jawaban, status |
| `agent_steps` | id, transaction_id, urutan, aksi, hasil, created_at (untuk jejak kerja agen) |

## 8. Struktur Repository (Usulan)

```
servismate/
├── app/                 # Next.js App Router (halaman + API routes)
│   └── api/             # endpoint agen, transaksi, pekerjaan, laporan
├── lib/
│   ├── agent/           # instruksi sistem, definisi tools, loop agen
│   └── supabase/        # client & query
├── components/
├── docs/                # diagram, catatan pitch
└── CLAUDE.md            # file ini
```

Alur Git: `main` untuk versi stabil, branch per fitur, merge lewat Pull Request.

## 9. Pembagian Tim (Usulan)

| Peran | Tanggung jawab |
|---|---|
| AI Engineer | Instruksi sistem, function calling, loop agen, uji akurasi struk |
| Backend | API routes, Supabase, deploy |
| Frontend | UI, kartu pertanyaan agen, dashboard, jejak agen |
| PM / Presenter | Data contoh, dokumentasi, pitch deck, video demo |

## 10. Langkah Berikutnya

1. Perbaiki struk contoh yang gagal dibaca.
2. Ganti konteks UI ke servis elektronik + tambah data pekerjaan dan pemasukan.
3. Implementasi agen dengan function calling (langkah agentic 1–5).
4. Siapkan data contoh dan skenario demo.
5. Siapkan video demo cadangan jika server/kuota bermasalah saat penjurian.
