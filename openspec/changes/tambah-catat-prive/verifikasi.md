# Verifikasi tambah-catat-prive

Tanggal: 15 Des 2026 · Lingkungan: `npm run dev` lokal (mode Supabase mock, tanpa GEMINI_API_KEY), viewport 360×800, data dari "Isi Data Contoh". Branch ditumpuk di atas `feat/tambah-janji-selesai`.

## Otomatis

- `npm test`: 82 test lolos.
  - Laporan bulanan: usaha Rp400.000, laba Rp600.000, pribadi Rp150.000. Transaksi yang menunggu konfirmasi tidak dihitung.
  - Otonomi: pribadi dari chat Rp50.000 → yakin, Rp1.500.000 → berisiko, dari foto → ragu. Semua test otonomi lama tetap lolos.
  - "Ambil pribadi tidak bisa dikaitkan ke pekerjaan".
  - Agen dengan model palsu:
    - "ambil 50 ribu buat makan" tersimpan otomatis tanpa pekerjaan, dengan jejak "Dicatat sebagai uang pribadi, tidak dikaitkan ke pekerjaan".
    - Model yang mengaitkan pribadi ke pekerjaan tetap menghasilkan `job_id` null.
    - "ambil 1,5 juta buat bayar kontrakan" → berisiko, dengan pilihan "Ya, uang pribadi" dan "Batalkan".
- `npm run typecheck` dan `npm run lint`: bersih.
- `npx @fission-ai/openspec validate tambah-catat-prive --strict`: lolos.

## Manual di viewport HP

| Scenario | Langkah | Hasil |
|---|---|---|
| Pilihan kategori | Catat Cepat → Kategori | Enam kategori pengeluaran, termasuk "Ambil Pribadi" |
| Pilihan pekerjaan disembunyikan | Pilih "Ambil Pribadi" | "Untuk pekerjaan (opsional)" hilang, `job_id` dikirim kosong |
| Data contoh | Isi Data Contoh → Riwayat | "Diambil pribadi bulan ini Rp50.000". Untung semua pekerjaan tidak berubah |
| Ada pengambilan pribadi | Catat Cepat Ambil Pribadi Rp100.000 | "Tersimpan.", Riwayat "Diambil pribadi bulan ini Rp150.000" |
| Laporan bulanan | Riwayat → Laporan Modal (KUR) | "Pengeluaran usaha bulan ini Rp405.000", "Estimasi laba usaha", dan "Diambil pribadi bulan ini (bukan biaya usaha) Rp150.000" terpisah |
| Edit transaksi | Edit transaksi Ambil Pribadi, lalu ganti ke Sparepart | Pilihan pekerjaan tersembunyi saat pribadi, lalu muncul lagi |

Console browser: tidak ada error dari aplikasi.

Laporan lain yang ikut dipisahkan (diperiksa lewat kode dan typecheck): ringkasan mingguan (`ringkas` memuat "diambil pribadi"), prompt Laporan Modal AI (`pribadi` di skema Zod), dan Ringkasan Keuangan AI (total usaha dan pribadi dihitung server). Pencarian harga toko termurah juga melewati transaksi pribadi.

## Belum diverifikasi

- Task 6.1, alur Chat/Suara "ambil 50 ribu buat makan" di browser: belum diuji karena GEMINI_API_KEY tidak tersedia di lingkungan lokal. Perilaku server sudah dibuktikan lewat test agen dengan model palsu, tapi tebakan kategori oleh Gemini sungguhan belum diuji.
- Penolakan server "Ambil pribadi tidak bisa dikaitkan ke pekerjaan" hanya diuji lewat unit test, karena UI tidak bisa mengirim kombinasi itu.
- Teks ringkasan mingguan dan narasi AI belum dijalankan, karena keduanya butuh cron secret atau Gemini.
