# Lucas Band 8.0 — IELTS Academic Workspace

A calm, distraction-free IELTS self-study platform built with **React + Vite + Tailwind CSS + Lucide React**, designed in the **Modern Academic Editorial** style (Oxford Navy `#1E3A8A` accent, Warm Paper / Sepia Reading / Dark modes, `Inter` + `Newsreader` + `JetBrains Mono`).

## Features Preserved & Rebuilt
- **6,751-entry Academic Lexicon** with SM-2 Spaced Repetition, distraction-free Deep Sentence Typing, Active Recall Quiz, and 2026 10-Topic Vault.
- **Computer-Delivered Split-Pane Workspaces** for Reading (with live text highlighting & margin notes), Listening (UK/AU/US TTS, dictation & Connected Speech Decoder), and Writing (real-time word counter, countdown timer & 4-criteria TR/CC/LR/GRA scorer).
- **Speaking Studio** with Parts 0–3 prompts, timed 1m/2m Part 2 Cue Card Simulator, voice recorder, and Part 3 follow-up reflex.
- **4-Skill Timed Mock Examination** with official IELTS rounding & history log.
- **Automatic Legacy Migration** from `lexiband_75_v2` plus JSON Backup/Restore.

## Local Development
```bash
npm install
npm run dev
```

## Automatic GitHub Pages Deployment
Push this repository to `main`. In GitHub **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**. Every push automatically builds and deploys `dist/` via `.github/workflows/deploy.yml`.
