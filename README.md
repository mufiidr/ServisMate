# ServisMate

**Rekan AI untuk Pembukuan Teknisi Servis Elektronik.** Foto struk atau ucapkan belanjaan, lalu agen AI mencatatnya dan mencocokkannya ke pekerjaan servis. Teknisi pun tahu untung bersih tiap pekerjaan.

Lomba GDGoC IPB University 2026, cabang Software Development, tema *Agentic Era: Human-AI Collaboration in the Digital Economy*.

## Status

**Online:** https://servismate.vercel.app (Vercel + Supabase Cloud). MVP sudah jalan (change `bangun-mvp-servismate`, roadmap #1–#11). Agen AI butuh `GEMINI_API_KEY`; tanpa kunci, fitur lain tetap bisa dipakai.

## Menjalankan di lokal

Butuh Node.js 20+ dan Docker Desktop (untuk Supabase lokal).

```powershell
npm install
npm run db:start        # Supabase lokal di Docker; migrasi otomatis diterapkan
copy .env.example .env.local
npm run dev             # http://localhost:3000
```

Isi `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: lihat keluaran `npx supabase status`.
- `GEMINI_API_KEY`: buat gratis di https://aistudio.google.com/apikey. Kunci ini hanya dipakai di server.

Buka aplikasi, tekan **Coba Tanpa Akun**, lalu **Isi Data Contoh** di Beranda, lalu coba **Foto Struk → Struk Contoh**.
Reset database lokal: `npm run db:reset`. Pemeriksaan: `npm run lint`, `npm run typecheck`, `npm test`.

> **Docker Desktop crash dengan error `dockerInference`?** Klik *Quit* (jangan *Reset to factory defaults*), lalu matikan *Settings → AI → Enable Docker Model Runner*.

## Deploy

- Database: `npx supabase db push --remote` mengirim migrasi baru ke Supabase Cloud. Login anonim harus aktif di *Authentication → Sign In / Providers*.
- Alur tamu: perangkat tanpa sesi selalu ke `/masuk`. Akun tamu hanya dibuat saat "Coba Tanpa Akun" ditekan. Sebelum demo, periksa batas *anonymous sign-ins* di *Authentication → Rate Limits*, karena semua pengunjung bisa terhitung dari IP server yang sama.
- Aplikasi: Vercel (proyek `servismate`). Env diatur di dashboard Vercel; nilainya sama dengan `.env.example`, dengan URL dan kunci publik Supabase Cloud.
- Supabase Free dijeda setelah 7 hari tanpa aktivitas: buka aplikasinya sebelum demo.

## Menjalankan versi produksi di Docker

Aplikasi juga bisa dijalankan sebagai container (build produksi Next.js `standalone`). Supabase tetap memakai `npm run db:start`.

```powershell
npm run db:start        # Supabase lokal harus menyala dulu
npm run docker:up       # build image servismate:lokal lalu jalankan di http://localhost:3000
npm run docker:logs     # lihat log aplikasi
npm run docker:down     # hentikan container
```

- Matikan `npm run dev` dulu, atau pakai port lain: `$env:APP_PORT=3001; npm run docker:up`.
- `NEXT_PUBLIC_*` ditanam ke image saat build; `GEMINI_API_KEY` hanya diberikan saat container jalan (dari `.env.local`), tidak pernah masuk image.
- Di dalam container, server memanggil Supabase lewat `host.docker.internal` (`SUPABASE_URL_INTERNAL`, diisi otomatis oleh `compose.yaml`).
- Service worker (PWA) hanya aktif di build produksi ini, bukan di `npm run dev`.

## Mulai kerja (dengan Claude Code)

1. Baca [openspec/constitution.md](openspec/constitution.md).
2. Lihat change berikutnya di [docs/roadmap.md](docs/roadmap.md), lalu jalankan `/openspec-propose <nama>`.
3. Review file di `openspec/changes/<nama>/`, lalu jalankan `/openspec-apply-change`.
4. Setelah lolos verifikasi, jalankan `/openspec-archive-change`.

Panduan lengkap untuk AI ada di [CLAUDE.md](CLAUDE.md). Persona agent ada di [.claude/agents/](.claude/agents/).

## Stack

Next.js (App Router) + TypeScript + Tailwind · Supabase · Gemini Flash · Vercel · PWA. Semuanya memakai paket gratis.
