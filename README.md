# 3 GitHub Hacks — 60s portrait motion-graphics short

A 1080×1920 @ 30 fps, 60-second vertical video (`#Shorts` / `Reels` / `TikTok`)
about three underused GitHub features, built with **Remotion** and voiced by a
**male English** neural voice-over.

| | |
|---|---|
| Composition | `GithubHacks` |
| Frame | 1080 × 1920 (9:16) |
| Rate | 30 fps · 1800 frames · 60.0 s |
| Codec | H.264 + AAC, CRF 16, PNG intermediates |
| Voice | `en-US-GuyNeural` (male, English — US) |
| Renderer | `swangle` (software GL — CPU-only safe) |

## The three hacks

1. **Search qualifiers** — `repo:facebook/react renovate stars:>1000` finds exactly
   the repo you want instead of scrolling results.
2. **Instant IDE** — press `.` on any repository and GitHub turns it into a full
   `github.dev` editor in the browser.
3. **Time travel** — `blame` any file to see the commit behind each line, then
   copy the raw source (or jump back to that commit).

Plus a pro move: `gh repo clone` from the GitHub CLI.

## Layout

```
src/
  index.ts          registerRoot
  Root.tsx          <Composition id="GithubHacks">
  GithubHacks.tsx   audio + 6 scene sequences + grade/grain/vignette stack
  theme.ts          THE theme object: colors, easings, springs, fonts
  timeline.ts       scene boundaries (single source of truth)
  constants.ts      FPS / WIDTH / HEIGHT / TOTAL_FRAMES
  fonts.ts          @font-face + FontFace delayRender loader
  sfx.ts            SFX cue map (35 hits) + music bed
  components/       Motion, Background (5-layer stack), Ui (SVG icon kit)
  scenes/           Scene1Hook … Scene6Cta
scripts/
  fetch-fonts.sh    pulls the two OFL TTFs (binary, not committed)
  gen-sfx.js        synthesizes 9 WAVs (noise whoosh, pops, riser, music bed)
  gen-narration.py  male English voice-over, one line per 10 s scene
  qc.js             static QC gate (timeline, clamps, assets, no emoji)
render.py           8-step cloud orchestrator (Node → npm → fonts → audio → render)
```

## Motion design rules this project follows

- No linear interpolation; every `interpolate()` is clamped and eased.
- Entrances animate opacity + translateY + scale via `spring()`; exits are
  ~12 frames (faster than entrances).
- Staggered word/list reveals at 3–6 frame offsets.
- Five-layer stack per scene: bg mesh → assets → graphics → grade → grain +
  vignette.
- One hero color (hack green `#3FB950`); all colors live in `theme.ts`.
- Icons are inline SVG, never emoji.

## Run locally

```bash
npm install
bash scripts/fetch-fonts.sh          # the two TTFs
node scripts/gen-sfx.js              # 9 WAVs
python3 scripts/gen-narration.py     # male English VO (needs edge-tts + ffmpeg)
npx remotion studio src/index.ts     # preview
npx remotion render src/index.ts GithubHacks output/github-hacks.mp4 \
  --codec h264 --audio-codec aac --crf 16 --image-format png --gl swangle
```

Or the whole pipeline in one command (what the Kaggle kernel runs):

```bash
python3 render.py
```

`render.py` installs Node ≥ 18, installs dependencies, fetches fonts, synthesizes
the SFX kit, generates the voice-over, ensures a Chromium binary, renders, then
verifies the MP4 with `ffprobe` and copies it to `/kaggle/working/`.

## Notes

- If `edge-tts` or `ffmpeg` is unavailable, `gen-narration.py` still writes a
  correctly-sized silent track so a debug render never breaks outright — but
  `render.py` is what you should use, since it reports the per-line sync status.
- Audio is frame-synced by construction: one spoken line per 10 s scene, placed
  at that scene's start.
- Fonts: Space Grotesk (display) + JetBrains Mono (code), both OFL, fetched from
  `google/fonts` so no binary blobs live in this repo.
[exit code: 0]