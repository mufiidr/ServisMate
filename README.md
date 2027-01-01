<div align="center">
  <img src="public/ikon/logo-servismate.png" alt="Logo ServisMate" width="120">
  <h1>ServisMate</h1>
  <p><b>Catat Cepat, Servis Tepat.</b><br>Rekan AI untuk Pembukuan Teknisi Servis Elektronik</p>
  <p><a href="https://servismate.vercel.app"><b>Buka aplikasi: servismate.vercel.app</b></a></p>
</div>

Teknisi memotret struk, mengetik, atau mengucapkan belanjaannya. Agen AI membaca isinya, mencocokkannya ke pekerjaan servis, lalu menyimpan atau bertanya dulu. Hasilnya, untung bersih tiap servis langsung terlihat.

Dibuat oleh **Tim Vision Query** untuk Tech League 2026 (GDGoC IPB University), cabang Software Development, tema *Agentic Era: Human-AI Collaboration in the Digital Economy*.

| AI bertanya saat ragu | Struk ganda ditahan | Untung tiap servis |
|---|---|---|
| <img src="docs/gambar/tanya.png" alt="Kartu pertanyaan asisten untuk struk dari toko baru" width="240"> | <img src="docs/gambar/ganda.png" alt="Asisten menahan struk yang mirip catatan lama" width="240"> | <img src="docs/gambar/untung.png" alt="Halaman servis TV dengan untung bersih" width="240"> |

**Isi:** [Fitur utama](#fitur-utama) · [Teknologi](#teknologi) · [Prasyarat](#prasyarat) · [Environment variable](#environment-variable) · [Menjalankan di lokal](#menjalankan-di-lokal) · [Contoh penggunaan](#contoh-penggunaan) · [Akun demo](#akun-demo) · [Lisensi dan ucapan terima kasih](#lisensi-dan-ucapan-terima-kasih)

## Fitur utama

- **Pencatatan oleh agen AI** dari foto struk, teks, atau suara (diubah menjadi teks oleh browser).
- **Untung per pekerjaan:** tagihan dikurangi belanja dan modal stok untuk servis itu.
- **Kartu pertanyaan dan ingatan toko:** agen bertanya saat ragu, lalu mengingat jawaban teknisi.
- **Peringatan di Beranda:** tagihan belum dibayar, janji terlewat, untung tipis, dan utang toko.
- **Asisten tanya jawab dan laporan** yang menjawab dari data usaha sendiri, termasuk ringkasan untuk pengajuan pinjaman.
- **PWA dan catat offline:** bisa dipasang di HP; catatan baru disimpan di perangkat, lalu dikirim saat online.

### Batas antara AI dan manusia

Model AI hanya mengusulkan. Keputusan menyimpan otomatis ditentukan aturan tetap di server ([`lib/domain/otonomi.ts`](lib/domain/otonomi.ts)), sehingga model tidak bisa melewatinya.

| Kondisi | Pemicu | Tindakan |
|---|---|---|
| **Yakin** | Satu pekerjaan cocok dan angka jelas; untuk foto, toko sudah dikenal | Disimpan otomatis, teknisi diberi tahu |
| **Ragu** | Toko baru, nol atau beberapa pekerjaan cocok, angka buram, atau total tidak sesuai | Disimpan sebagai draf, teknisi memilih |
| **Berisiko** | Struk mirip catatan lama, atau nominal mulai Rp1.000.000 | Wajib dikonfirmasi teknisi |

Agen pencatat memakai *function calling* Gemini dengan delapan tools: `baca_struk`, `cari_pekerjaan_aktif`, `cek_aturan`, `cek_duplikat`, `cek_stok`, `cari_riwayat_harga`, `simpan_transaksi`, dan `tanya_pengguna`. Langkahnya dapat dilihat teknisi pada setiap transaksi. Asisten tanya jawab memakai tools terpisah yang hanya membaca data.

## Teknologi

| Bagian | Teknologi |
|---|---|
| Antarmuka dan server | Next.js 16 (App Router), React 19, TypeScript *strict*, Tailwind CSS 4 |
| Database, akun, penyimpanan foto | Supabase (PostgreSQL dengan Row Level Security, Auth, Storage) |
| AI | Gemini lewat `@google/genai`: `gemini-3.5-flash-lite`, cadangan `gemini-3.5-flash` |
| Validasi dan pengujian | Zod, Vitest, GitHub Actions |
| Hosting | Vercel, termasuk tugas terjadwal mingguan |

```
app/         halaman dan Route Handler
components/  komponen antarmuka
lib/agent/   agen pencatat, tools, dan klien Gemini
lib/domain/  aturan otonomi, hitungan uang, dan tools asisten
supabase/    migrasi database
openspec/    spesifikasi dan rencana perubahan
docs/        roadmap dan hasil uji baca struk
```

## Prasyarat

- Node.js 24 (versi yang dipakai CI), atau minimal 22.13
- Docker Desktop, untuk menjalankan Supabase di komputer sendiri
- API key Gemini, gratis di [Google AI Studio](https://aistudio.google.com/apikey). Tanpa kunci, aplikasi tetap bisa dipakai secara manual, tetapi fitur AI tidak aktif.

## Environment variable

Salin `.env.example` menjadi `.env.local`, lalu isi nilainya. Jangan pernah meng-commit `.env.local`.

| Nama | Wajib | Kegunaan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Ya | Alamat Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Ya | Kunci publik Supabase |
| `GEMINI_API_KEY` | Untuk fitur AI | Kunci Gemini, hanya dipakai di server |
| `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL` | Tidak | Mengganti model utama dan cadangan |
| `SUPABASE_SERVICE_ROLE_KEY` | Untuk tugas mingguan dan sebagian aksi akun | Kunci admin Supabase, hanya di server |
| `CRON_SECRET` | Untuk tugas mingguan | Mengamankan `/api/cron/mingguan` |
| `SUPABASE_URL_INTERNAL` | Tidak | Alamat Supabase dari dalam container; diisi otomatis oleh `compose.yaml` |

## Menjalankan di lokal

```powershell
git clone https://github.com/mufiidr/ServisMate.git
cd ServisMate
npm install
npm run db:start              # Supabase lokal; migrasi diterapkan otomatis
npx supabase status           # lihat URL dan publishable key
copy .env.example .env.local  # macOS/Linux: cp .env.example .env.local
```

Isi `.env.local` dengan nilai dari `npx supabase status` dan kunci Gemini, lalu jalankan:

```powershell
npm run dev                   # http://localhost:3000
```

Pemeriksaan kode:

```powershell
npm run lint
npm run typecheck
npm test
npx @fission-ai/openspec validate --all --strict
```

`npm run db:reset` mengosongkan database lokal dan menerapkan ulang migrasinya.

<details>
<summary><b>Menjalankan versi produksi dengan Docker</b></summary>

```powershell
npm run db:start        # Supabase lokal harus menyala dulu
npm run docker:up       # http://localhost:3000
npm run docker:logs     # lihat log aplikasi
npm run docker:down     # hentikan container
```

- Matikan `npm run dev` dulu, atau pakai port lain: `$env:APP_PORT=3001; npm run docker:up`.
- `NEXT_PUBLIC_*` ditanam saat build. `GEMINI_API_KEY` hanya diberikan saat container berjalan dan tidak masuk ke image.
- Service worker PWA hanya aktif di build produksi, bukan di `npm run dev`.
- Bila Docker Desktop gagal dengan error `dockerInference`, pilih *Quit* (jangan *Reset to factory defaults*), lalu matikan *Settings → AI → Enable Docker Model Runner*.

</details>

<details>
<summary><b>Deploy ke Vercel dan Supabase Cloud</b></summary>

- **Database:** `npx supabase db push --remote` mengirim migrasi baru. Aktifkan login anonim di *Authentication → Sign In / Providers*.
- **Aplikasi:** hubungkan repositori ke Vercel, lalu isi environment variable di dashboard dengan nilai dari Supabase Cloud.
- **Sebelum demo:** periksa batas *anonymous sign-ins* di *Authentication → Rate Limits*, karena semua tamu bisa terhitung dari alamat IP server yang sama. Supabase paket gratis dijeda setelah 7 hari tanpa aktivitas.

</details>

## Contoh penggunaan

Alur ini bisa dicoba di [aplikasi online](https://servismate.vercel.app) tanpa menyiapkan apa pun.

1. Tekan **Coba Tanpa Akun**, lalu **Isi Data Contoh** di Beranda.
2. Buka **Catat → Foto Struk**, lalu tekan **Struk Contoh**.
3. Agen membaca struk Toko Jaya Elektronik senilai Rp85.000. Karena tokonya baru, agen bertanya untuk pekerjaan mana belanja itu.
4. Pilih **Servis TV Bu Rina**. Belanja masuk ke servis itu, dan untungnya dihitung ulang.
5. Kirim **Struk Contoh** sekali lagi. Agen mengenali struk yang mirip dan menahannya sampai kamu memutuskan.
6. Coba **Ketik/Suara**, misalnya: `Tadi beli kapasitor 15 ribu buat kulkas Pak Budi`.
7. Tekan tombol **AI** dan tanyakan tagihan yang belum dibayar.

Jawaban AI dapat sedikit berbeda setiap kali. Bila kuota Gemini habis, aplikasi menawarkan pengisian manual.

## Akun demo

**Tidak perlu username atau password.** Tekan **Coba Tanpa Akun** di halaman masuk. Setiap perangkat mendapat akun tamu sendiri, sehingga data penguji tidak saling tercampur. Gunakan **Isi Data Contoh** untuk mengisi pekerjaan, transaksi, dan stok fiktif.

## Pengujian

Unit test mencakup aturan otonomi, hitungan uang, deteksi struk ganda, dan alur agen. Lint, typecheck, test, dan validasi OpenSpec juga berjalan di GitHub Actions.

Pada uji awal di aplikasi online, 29 dari 30 struk sintetis terbaca dengan total yang benar. Setelah perbaikan, 42 dari 42 struk uji terbaca benar. Struk ini dibuat dengan komputer, jadi hasilnya bukan ukuran akurasi untuk foto struk asli. Rinciannya ada di [docs/uji-struk](docs/uji-struk/README.md).

## Pengembangan

Proyek ini memakai *Spec-Driven Development* dengan OpenSpec: setiap perubahan perilaku ditulis sebagai spesifikasi sebelum dikerjakan. Mulai dari [openspec/constitution.md](openspec/constitution.md) dan [docs/roadmap.md](docs/roadmap.md). Panduan untuk agen AI ada di [CLAUDE.md](CLAUDE.md).

## Lisensi dan ucapan terima kasih

© 2026 Tim Vision Query: Muhammad Mufiid Ramadhan dan Yusuf. Seluruh hak cipta dilindungi.

Proyek ini tidak memakai lisensi open source. Kodenya dibuka agar dapat ditinjau dan dijalankan untuk penilaian Tech League 2026. Penyalinan, pengubahan, atau penyebaran di luar keperluan itu memerlukan izin tertulis dari tim.

Library utama tetap mengikuti lisensinya masing-masing:

- **MIT:** Next.js, React, Supabase JS, Supabase SSR, Zod, Tailwind CSS, Vitest, react-easy-crop
- **Apache-2.0:** Google Gen AI SDK, TypeScript

Terima kasih kepada GDGoC IPB University sebagai penyelenggara, para pengelola proyek open source di atas, dan [agency-agents](https://github.com/msitarzewski/agency-agents) (MIT) yang menjadi dasar persona agen pengembangan.

**Penggunaan alat AI:** Claude Code dipakai untuk penulisan kode, spesifikasi, pengujian, dan dokumentasi. Google AI Studio dipakai untuk mengembangkan asisten tanya jawab. ServisMate dikembangkan dari gagasan prototipe CatatStruk milik tim.
