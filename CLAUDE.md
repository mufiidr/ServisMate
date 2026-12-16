# ServisMate — Panduan untuk AI Agent

ServisMate adalah rekan AI untuk pembukuan teknisi servis elektronik (Lomba GDGoC IPB 2026). Proyek ini memakai **Spec-Driven Development dengan OpenSpec**.

## Baca dulu (urut)

1. `openspec/constitution.md`: aturan yang tidak boleh dilanggar (stack, keamanan, aturan otonomi agen, Definition of Done).
2. `docs/roadmap.md`: urutan change dan prioritasnya.
3. `openspec/specs/`: perilaku sistem saat ini (sumber kebenaran).
4. Konteks domain, bila perlu: `docs/proposal/ServisMate-konteks-proyek.md` dan `docs/proposal/ServisMate-Proposal-Teknis-V4.pdf`.

## Alur kerja wajib

```
/openspec-explore           (opsional) diskusikan ide
/openspec-propose <nama>    buat proposal + delta spec + design + tasks
   ↳ tunggu review manusia
/openspec-apply-change      implementasi task satu per satu
   ↳ qa-reality-checker memverifikasi
/openspec-archive-change    gabungkan delta ke openspec/specs/
```

- Jangan menulis kode fitur tanpa change di `openspec/changes/`.
- Jangan langsung apply setelah propose; tunggu persetujuan pengguna.
- Perbarui kolom Status di `docs/roadmap.md` saat sebuah change berpindah tahap.

## Subagent (`.claude/agents/`)

| Agent | Kapan dipakai |
|---|---|
| `product-spec-writer` | menyusun/merapikan proposal, spec, scenario, tasks OpenSpec |
| `backend-architect` | skema Supabase, migrasi, RLS, Route Handler, logika bisnis |
| `frontend-developer` | UI Next.js mobile-first, komponen, PWA, state client |
| `ai-agent-engineer` | Gemini function calling, tools agen, aturan otonomi, prompt sistem |
| `ui-ux-designer` | alur layar, kartu pertanyaan agen, copywriting UI Bahasa Indonesia |
| `qa-reality-checker` | verifikasi change terhadap spec dan DoD sebelum archive |
| `devops-engineer` | Vercel, Supabase project, env, GitHub Actions, Vercel Cron |

Struktur persona diadaptasi dari [msitarzewski/agency-agents](https://github.com/msitarzewski/agency-agents) (MIT) dan disesuaikan untuk ServisMate.

## Perintah (setelah `setup-fondasi-proyek` selesai)

```
npm run dev
npm run lint
npm run typecheck
npm test
npx @fission-ai/openspec validate --strict
```

## Struktur folder

```
openspec/            constitution, config, specs (kebenaran), changes (rencana)
.claude/agents/      persona subagent
.claude/skills/      skill OpenSpec (dibuat oleh `openspec init`)
docs/proposal/       proposal teknis ServisMate (+ arsip CatatStruk)
docs/roadmap.md      urutan change
docs/admin/          data pribadi tim (di-gitignore, jangan dibaca/diunggah)
```

## Aturan singkat

- Seluruh kode memakai TypeScript strict. Teks UI dalam Bahasa Indonesia.
- Uang disimpan sebagai integer rupiah. API key hanya di server.
- Jangan membaca, menyalin, atau mengunggah isi `docs/admin/`.
