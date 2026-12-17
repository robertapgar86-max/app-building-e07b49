# D minor Studio — Product Roadmap

D minor Studio turns one idea into a finished song, music video, speech, short or set of lyrics. The full pipeline already exists as a Python script (`pipeline/studio.py`); this roadmap brings it to the web as a product people can sign up for, preview for free and pay to render.

## Milestone 1 — Product surface ✅

- Landing page (`/`) with the five modes, the five-step pipeline and preview-first pitch.
- Studio (`/studio`): mode picker, full Sound Designer (genre blend up to 3, BPM, key, time signature, energy, mood, instruments, vocals, language, era, free text) with the live music prompt, lyrics / script / track inputs, output options (format, Lite vs AI Motion, captions) and a simulated preview render with staged progress and a Screening Room player.
- Pen (`/pen`): lyric editor with live per-line syllable counts, Fix / Finish / Hook / Flow actions (stubbed results), and a live, free rhyme finder.
- Screening Room (`/library`): grid of past renders (stubbed).
- All stub data lives in `src/lib/fixtures.ts`.

## Milestone 2 — Pen goes live (AI lyric writer)

- Server endpoints for `fix`, `finish`, `hook`, `flow`, ported from `pen()` in the pipeline, running on Netlify AI Gateway (no provider keys to manage).
- Replace `PEN_STUBS` with real responses; keep the existing JSON shapes.

## Milestone 3 — Accounts and projects

- Netlify Identity sign-up / log-in.
- Netlify Database tables: users' projects (idea, mode, Sound Designer settings, lyrics/script), renders (status, stage, preview flag, output URLs, title, plan JSON).
- Studio settings autosave to a project; Screening Room reads real renders.

## Milestone 4 — Render backend

- Run the pipeline as a long-lived job (Netlify Server or background functions) fed by a render queue.
- Port or wrap `studio.py`: ffmpeg + beat detection need a runtime with ffmpeg; decide between a containerised Python worker or a Node port. Store audio, keyframes, clips and final MP4s in Netlify Blobs.
- Stream the `1/5 … 5/5` progress lines to the Studio's stage list (Server-Sent Events).
- Uploads for Song → Video (track) stored in Blobs.

## Milestone 5 — Models and licensing

- Swap music/song/video models to commercially licensed ones before charging (MusicGen weights are non-commercial).
- Keyframes through AI Gateway image models where possible; video motion and song generation through a connected provider.

## Milestone 6 — Billing and limits

- Free previews (watermarked, 20–40 s) with per-user limits; paid full renders (Lite vs AI Motion pricing).
- Checkout, credits and receipts; downloads and thumbnails unlocked on full renders.

## Milestone 7 — Polish

- Share pages for finished videos, social export presets, render history search, email when a full render finishes.
