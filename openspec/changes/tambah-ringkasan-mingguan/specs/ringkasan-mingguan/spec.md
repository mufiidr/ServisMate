# Spec Delta

## Purpose

Menyusun ringkasan keuangan minggu lalu untuk setiap teknisi secara otomatis lewat Vercel Cron, dan menampilkannya di Beranda, tanpa membuka celah akses ke data pengguna lain.

## ADDED Requirements

### Requirement: Route cron hanya bisa dipanggil dengan CRON_SECRET

Route `GET /api/cron/mingguan` SHALL menolak setiap permintaan yang header `authorization`-nya tidak sama dengan `Bearer <CRON_SECRET>`. Bila `CRON_SECRET` kosong atau tidak diset, route MUST menolak semua permintaan. Permintaan yang ditolak MUST NOT membaca atau menulis data apa pun.

#### Scenario: Token salah ditolak
- **WHEN** route dipanggil dengan header `authorization: Bearer salah`
- **THEN** respons berstatus 401 dengan isi `{"error":"Tidak diizinkan."}`
- **AND** tidak ada baris baru di `weekly_summaries`

#### Scenario: Secret belum diisi
- **WHEN** `CRON_SECRET` kosong dan route dipanggil dengan header apa pun
- **THEN** respons berstatus 503 dengan isi `{"error":"CRON_SECRET belum diisi."}`
- **AND** tidak ada baris baru di `weekly_summaries`

### Requirement: Panggilan cron tidak membuat sesi anonim

Permintaan ke path `/api/cron/*` MUST NOT memicu `signInAnonymously()`, baik di proxy maupun di route, dan MUST NOT mengirim cookie sesi `sb-servismate-auth-token`.

#### Scenario: Cron dipanggil tanpa cookie
- **WHEN** route cron dipanggil tanpa cookie
- **THEN** respons tidak berisi header `Set-Cookie` untuk `sb-servismate-auth-token`
- **AND** jumlah pengguna di Supabase Auth tidak bertambah

### Requirement: Ringkasan disusun per pengguna yang punya data

Saat dipanggil dengan token benar, route SHALL menyusun satu ringkasan untuk setiap pengguna yang punya minimal satu baris di `jobs` atau `transactions`. Setiap ringkasan MUST hanya memakai data milik pengguna itu.

#### Scenario: Dua pengguna dihitung terpisah
- **WHEN** pengguna A punya uang masuk Rp500.000 dan pengguna B punya uang masuk Rp200.000 pada minggu lalu, lalu cron dijalankan
- **THEN** baris A berisi pendapatan 500000 dan baris B berisi pendapatan 200000

#### Scenario: Pengguna tanpa data dilewati
- **WHEN** sebuah pengguna anonim tidak punya pekerjaan maupun transaksi
- **THEN** tidak ada baris ringkasan untuk pengguna itu

### Requirement: Angka ringkasan memakai rumus Beranda

Angka ringkasan SHALL dihitung dengan fungsi domain yang sama dengan Beranda:

- **Pendapatan:** uang masuk final dalam periode.
- **Pengeluaran:** pengeluaran usaha final dalam periode, tanpa Ambil Pribadi.
- **Untung:** pendapatan dikurangi pengeluaran.
- **Piutang:** sisa tagihan semua pekerjaan selesai, dari seluruh transaksi.

Transaksi yang menunggu konfirmasi MUST NOT dihitung.

#### Scenario: Draf dan Ambil Pribadi tidak dihitung
- **WHEN** minggu lalu pengguna punya uang keluar final Rp100.000 kategori Sparepart, uang keluar Rp50.000 kategori Ambil Pribadi, dan draf uang keluar Rp70.000 yang menunggu konfirmasi
- **THEN** ringkasannya berisi pengeluaran 100000
- **AND** kalimat ringkasnya menyebut "diambil pribadi Rp50.000"

### Requirement: Periode ringkasan adalah minggu lalu Senin s.d. Minggu

Ringkasan SHALL mencakup tanggal Senin s.d. Minggu dari minggu sebelum tanggal cron dijalankan, dihitung dengan zona waktu Asia/Jakarta. `minggu_mulai` MUST berisi tanggal Senin tersebut, dan `isi.periode` MUST berformat `YYYY-MM-DD s.d. YYYY-MM-DD`.

#### Scenario: Cron hari Senin
- **WHEN** cron dijalankan pada Senin 21 Desember 2026 pukul 01.00 WIB
- **THEN** `minggu_mulai` bernilai `2026-12-14` dan `isi.periode` bernilai `2026-12-14 s.d. 2026-12-20`

#### Scenario: Cron dijalankan di tengah minggu
- **WHEN** cron dijalankan manual pada Kamis 24 Desember 2026
- **THEN** periodenya tetap `2026-12-14 s.d. 2026-12-20`

### Requirement: Satu ringkasan per pengguna per minggu

Tabel `weekly_summaries` MUST punya paling banyak satu baris untuk setiap pasangan `(user_id, minggu_mulai)`. Menjalankan cron ulang untuk minggu yang sama SHALL memperbarui angka di baris yang ada.

#### Scenario: Cron dijalankan dua kali
- **WHEN** cron dijalankan dua kali untuk minggu yang sama, dan di antaranya ada transaksi masuk baru Rp85.000 bertanggal minggu itu
- **THEN** hanya ada satu baris untuk pengguna dan minggu itu
- **AND** pendapatannya sudah termasuk Rp85.000

### Requirement: Jadwal otomatis setiap Senin

`vercel.json` SHALL mendaftarkan `/api/cron/mingguan` sebagai Vercel Cron dengan jadwal `0 18 * * 0`, yaitu Minggu 18.00 UTC atau Senin 01.00 WIB.

#### Scenario: Konfigurasi jadwal
- **WHEN** `vercel.json` dibaca
- **THEN** blok `crons` berisi `{ "path": "/api/cron/mingguan", "schedule": "0 18 * * 0" }`

### Requirement: Kunci service role hanya di server

Kunci `SUPABASE_SERVICE_ROLE_KEY` MUST hanya dibaca oleh kode server yang diimpor lewat `server-only`, dan MUST NOT memakai awalan `NEXT_PUBLIC_`. Bila Supabase aktif tetapi kunci kosong, route cron SHALL berhenti tanpa menulis data.

#### Scenario: Kunci service role kosong
- **WHEN** Supabase aktif, `SUPABASE_SERVICE_ROLE_KEY` kosong, dan cron dipanggil dengan token benar
- **THEN** respons berstatus 500 dengan isi `{"ok":false,"error":"SUPABASE_SERVICE_ROLE_KEY belum diisi."}`
- **AND** tidak ada baris baru di `weekly_summaries`

#### Scenario: Kunci tidak ikut ke browser
- **WHEN** hasil build client diperiksa
- **THEN** tidak ada bundle client yang memuat nama atau nilai `SUPABASE_SERVICE_ROLE_KEY`

### Requirement: Beranda menampilkan ringkasan minggu lalu

Beranda SHALL menampilkan kartu berjudul "Ringkasan minggu lalu" dari baris `weekly_summaries` terbaru milik pengguna yang sedang membuka aplikasi. Kartu memuat:

- periode dalam format tanggal Indonesia;
- Pendapatan, Pengeluaran, Untung, dan Piutang dalam format rupiah.

Bila pengguna belum punya ringkasan, kartu MUST NOT ditampilkan. Pengguna MUST NOT melihat ringkasan milik pengguna lain.

#### Scenario: Ringkasan ada
- **WHEN** ringkasan terbaru pengguna berisi pendapatan 500000, pengeluaran 100000, untung 400000, dan piutang 85000 untuk periode 2026-12-14 s.d. 2026-12-20
- **THEN** Beranda menampilkan kartu "Ringkasan minggu lalu" dengan teks "14 Des 2026 s.d. 20 Des 2026", "Pendapatan Rp500.000", "Pengeluaran Rp100.000", "Untung Rp400.000", dan "Piutang Rp85.000"

#### Scenario: Belum ada ringkasan
- **WHEN** pengguna belum punya baris di `weekly_summaries`
- **THEN** kartu "Ringkasan minggu lalu" tidak tampil dan bagian Beranda lain tetap tampil seperti biasa
