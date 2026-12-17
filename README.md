# D minor Studio

Idea in, finished piece out. D minor Studio turns a single idea into a finished song, music video, speech, 30-second short, or polished lyrics — and every render starts as a fast, free preview so people hear and see it before paying.

## What's here

- **Landing page** (`/`) — the product pitch, the five modes and the render pipeline.
- **Studio** (`/studio`) — pick a mode (Song → Video, Create, Speech, Short), shape the music in the Sound Designer, add lyrics/script/track, choose format and motion, and run a preview render with live stages and a playable Screening Room preview.
- **Pen** (`/pen`) — AI lyric writer: Fix, Finish, Hook, Flow and a free rhyme finder, with live per-line syllable counts.
- **Screening Room** (`/library`) — your previews and full renders.

The original render pipeline lives in `pipeline/studio.py` and is the reference for the backend milestones.

## Tech

TanStack Start (React 19, TanStack Router), Tailwind CSS 4, shadcn/ui, deployed on Netlify. Images are served through the Netlify Image CDN. The rhyme finder uses the free Datamuse API from the browser.

## Run locally

```bash
pnpm install
netlify dev   # or: pnpm dev
```

## Roadmap

The UI is live with stubbed render and lyric results. Next up: live AI lyric actions, accounts and saved projects, the render backend with live progress, licensed models, and billing. See [PLAN.md](PLAN.md).
