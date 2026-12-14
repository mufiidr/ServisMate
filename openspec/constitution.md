# Constitution ServisMate

Prinsip yang **tidak boleh dilanggar** oleh setiap proposal, spec, design, task, dan kode ServisMate.
Jika sebuah change bertentangan dengan dokumen ini, change itu yang harus diubah, atau constitution diamandemen lebih dulu lewat PR tersendiri (lihat §9).

Sumber: `docs/proposal/ServisMate-Proposal-Teknis-V4.pdf` dan `docs/proposal/ServisMate-konteks-proyek.md`.

---

## 1. Misi

ServisMate adalah rekan AI untuk pembukuan teknisi servis elektronik: foto struk atau ucapkan belanjaan → agen AI mencatat dan mencocokkannya ke pekerjaan servis → teknisi tahu **untung bersih per pekerjaan**.
Produk dibuat untuk lomba GDGoC IPB, cabang Software Development, dengan tema *"Agentic Era: Human-AI Collaboration in the Digital Economy"*.

Persona acuan: **Mas Andi**, 30 tahun, teknisi di Bogor, 3–5 pekerjaan per minggu, pakai HP Android, struk tercampur di dompet.

## 2. Prinsip Produk

- **P1. Agen sungguhan, bukan OCR.** Setiap fitur AI dijalankan oleh agen yang memanggil tools (Gemini function calling), mengambil keputusan, dan menjalankan beberapa langkah. Satu panggilan "baca gambar" saja tidak memenuhi syarat lomba.
- **P2. Manusia memegang keputusan.** Aturan otonomi berlaku di seluruh aplikasi:

  | Kondisi | Contoh | Tindakan agen |
  |---|---|---|
  | Yakin | aturan toko ada, hanya satu pekerjaan cocok | simpan otomatis, lalu beri tahu |
  | Ragu | beberapa pekerjaan cocok, angka buram, toko baru | tanya lewat kartu pertanyaan |
  | Berisiko | kemungkinan duplikat, nominal besar | wajib konfirmasi sebelum menyimpan |

  Agen tidak boleh menghapus data atau mengirim pesan ke pelanggan tanpa persetujuan eksplisit teknisi.
- **P3. Transparan.** Setiap transaksi hasil agen menyimpan dan menampilkan jejak langkah agen (`agent_steps`). Angka yang tidak yakin ditandai kuning (`is_uncertain`).
- **P4. Belajar dari koreksi.** Jawaban dan koreksi teknisi disimpan sebagai aturan (`category_rules`) dan dipakai pada keputusan berikutnya.
- **P5. Untung per pekerjaan adalah nilai jual utama.** Fitur yang tidak mendukung pencatatan, pencocokan ke pekerjaan, atau pemahaman untung/rugi punya prioritas lebih rendah.
- **P6. Bahasa pengguna.** Seluruh teks UI memakai Bahasa Indonesia sehari-hari yang mudah dipahami teknisi, tanpa jargon akuntansi. Nominal ditulis `Rp85.000`, tanggal `10 Des 2026`.

## 3. Batasan Teknis (Tech Stack Terkunci)

- **Satu bahasa:** TypeScript (mode `strict`) untuk seluruh kode. Tidak ada Python, Wasmer, atau backend terpisah.
- **Framework:** Next.js App Router. Backend memakai Route Handlers / Server Actions di proyek yang sama. Styling memakai Tailwind CSS.
- **Data:** Supabase (PostgreSQL + Storage). Skema diubah **hanya lewat file migrasi** di repo, tidak lewat klik di dashboard.
- **AI:** Gemini Flash versi stabil lewat `@google/genai` (atau Vercel AI SDK). Groq opsional sebagai cadangan.
- **Hosting:** Vercel Hobby. Vercel Cron untuk tugas terjadwal.
- **PWA:** Web App Manifest + Service Worker + IndexedDB. Cache aplikasi di perangkat < 5 MB.
- **Biaya nol:** hanya paket gratis. Dependensi atau layanan berbayar tidak boleh ditambahkan.
- **Dependensi baru** harus disebut beserta alasannya di `design.md` change terkait. Utamakan fitur bawaan platform dan library yang sudah terpasang.

## 4. Keamanan dan Data

- API key (Gemini, Groq, Supabase service role) **hanya** ada di environment variable server (Vercel). Tidak boleh di-commit, tidak boleh diimpor oleh kode client, dan tidak boleh memakai prefix `NEXT_PUBLIC_`.
- Semua input dari luar (body request, hasil AI, file unggahan) divalidasi dengan skema (mis. Zod) sebelum dipakai atau disimpan. Keluaran AI diperlakukan sebagai input tidak tepercaya.
- Keluaran `baca_struk` memakai Structured Output (JSON Schema) yang sama dengan skema validasi di server.
- Row Level Security Supabase aktif di setiap tabel yang menyimpan data pengguna.
- Foto struk dikompres di browser lalu diunggah langsung ke Supabase Storage. API hanya menerima URL, karena batas body Vercel sekitar 4,5 MB.
- Data pribadi pelanggan (nama, no. HP) tidak dikirim ke layanan selain yang tercantum di §3.

## 5. Keandalan dan Batas Paket Gratis

- Pesan error **wajib membedakan** "foto buram / tidak terbaca" dari "server AI sibuk / kuota habis (429)".
- Error 429 dari Gemini memicu model cadangan atau pesan coba-lagi. Error 429 tidak boleh membuat aplikasi crash.
- Jumlah subtotal item dibandingkan dengan total. Jika selisih, status transaksi menjadi **Perlu Dicek**.
- Uang disimpan sebagai **integer rupiah** (`bigint`). Tipe float tidak boleh dipakai untuk uang.
- Target: ekstraksi AI < 4 detik di 4G. Kompresi gambar dilakukan di browser.

## 6. UX dan Aksesibilitas

- **Mobile-first**, dirancang untuk layar 360–414 px. Desktop hanya bonus.
- Palet warna: navy `#10375C` (utama), latar `#F4F6FF`, kuning `#F3C623` (penanda Perlu Dicek), oranye `#EB8317` (aksen perhatian; jangan untuk latar teks putih).
- Gaya visual: permukaan navy `pola-gelap` polos; aksen jalur sirkuit (`hiasan-sirkuit`) hanya di panel navy besar, di pojok kanan atas dan memudar; latar terang dan header tetap polos, Space Grotesk untuk judul & angka (`font-display`/`angka`), Inter untuk teks. Ikon hanya dari `components/ikon.tsx`, tanpa emoji di UI. Grafik maksimal 3–4 kategori, selalu dengan legenda berlabel + angka. Kontras teks minimal WCAG 2.1 AA.
- Target sentuh minimal 44×44 px. Setiap elemen interaktif bisa dipakai dengan keyboard dan punya label aksesibel.
- Menu navigasi sama di semua halaman.
- Setiap layar kosong menawarkan aksi berikutnya (mis. "Isi Data Contoh").

## 7. Alur Kerja Spec-Driven Development (OpenSpec)

1. **Tidak ada kode tanpa change.** Setiap fitur atau perubahan perilaku dimulai dengan `/openspec-propose` → `openspec/changes/<nama>/` berisi `proposal.md`, delta `specs/`, `design.md` (bila perlu), dan `tasks.md`.
2. **Review sebelum implementasi.** Proposal disetujui manusia sebelum `/openspec-apply-change` dijalankan.
3. **Spec adalah sumber kebenaran.** Requirement memakai `SHALL`/`MUST` dan setiap requirement punya minimal satu `#### Scenario:` (WHEN/THEN) yang bisa diuji.
4. **Selesai berarti di-archive.** Setelah lolos verifikasi, `/openspec-archive-change` menggabungkan delta ke `openspec/specs/`.
5. Perbaikan bug kecil yang tidak mengubah perilaku spec (typo, styling) boleh tanpa change, tetapi tetap lewat PR.
6. Urutan change mengikuti `docs/roadmap.md`. Fitur **Wajib** lebih dulu daripada **Nilai plus** dan **Bila sempat**.

## 8. Definition of Done

Sebuah task atau change dianggap selesai bila:

- [ ] Semua scenario di delta spec terpenuhi dan dibuktikan dengan test atau bukti manual (screenshot/rekaman) yang dicatat.
- [ ] `npm run lint`, `npm run typecheck`, dan `npm test` hijau.
- [ ] Logika bisnis (hitung untung, aturan otonomi, deteksi duplikat, validasi total) punya unit test.
- [ ] Alur utama yang disentuh diuji di viewport HP.
- [ ] Tidak ada secret di diff, dan tidak ada `console.error` baru di browser.
- [ ] `openspec validate --strict` lolos untuk change tersebut.
- [ ] Teks UI berbahasa Indonesia dan konsisten.

## 9. Git dan Kolaborasi

- `main` selalu bisa di-deploy. Kerja dilakukan di branch `feat/<nama-change>`, `fix/...`, atau `docs/...`, lalu di-merge lewat Pull Request.
- Nama branch sebaiknya sama dengan nama change OpenSpec.
- Pesan commit memakai Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`).
- **Amandemen constitution:** lewat PR tersendiri yang menjelaskan alasannya dan disetujui minimal satu anggota tim lain. Naikkan versi di bawah ini.

---

Versi 1.0.0 · Disahkan 12 Desember 2026
