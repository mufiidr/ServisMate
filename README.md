# ServisMate

**Rekan AI untuk Pembukuan Teknisi Servis Elektronik.** Foto struk atau ucapkan belanjaan, lalu agen AI mencatatnya dan mencocokkannya ke pekerjaan servis. Teknisi pun tahu untung bersih tiap pekerjaan.

Lomba GDGoC IPB University 2026, cabang Software Development, tema *Agentic Era: Human-AI Collaboration in the Digital Economy*.

## Status

Tahap persiapan Spec-Driven Development. Kode aplikasi belum dibuat. Mulai dari change pertama di [docs/roadmap.md](docs/roadmap.md).

## Mulai kerja (dengan Claude Code)

1. Baca [openspec/constitution.md](openspec/constitution.md).
2. Di Claude Code, jalankan `/openspec-propose setup-fondasi-proyek`.
3. Review file di `openspec/changes/setup-fondasi-proyek/`, lalu jalankan `/openspec-apply-change`.
4. Setelah lolos verifikasi, jalankan `/openspec-archive-change`.

Panduan lengkap untuk AI ada di [CLAUDE.md](CLAUDE.md). Persona agent ada di [.claude/agents/](.claude/agents/).

## Stack

Next.js (App Router) + TypeScript + Tailwind · Supabase · Gemini Flash · Vercel · PWA. Semuanya memakai paket gratis.
