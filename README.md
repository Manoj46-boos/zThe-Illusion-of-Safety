# 🌀 The Illusion of Safety — Video Studio

Renders the complete YouTube script — **"Catastrophe Bonds: The 8% Coupon a Hurricane Can Cancel"** — as a premium documentary, frame by frame, and saves a YouTube-ready MP4.

- **~26 minutes** at 1080p/30 — the full script, 6 acts, 72 beats, every visual cue from the production script
- **Neural voiceover** (free Microsoft Edge voices — Brian by default) with word-level timing
- **Open karaoke captions** — no pill; the spoken word turns the chapter accent
- **The Storm Register design** — a luminous limestone editorial world that *darkens into a deep sea-green storm register* for the risk acts (Mariah Re, the models, Ian, the case against) and returns to light for the Break-Even Card. Never black, never the previous film's gray-navy and champagne.
- **The Underwriter** — the presenter: a 6.3-head ink-and-wash figure in a long coat, with 2-bone IK contact poses (hand to chin, hands in pockets, arms crossed), breathing, blinks and viseme lip-sync. A clean break from the K-shaped stick man.
- **33 bespoke scenes** built from the script's [VISUAL] cues — the catastrophe event report whose two rows slide NON-METRO → METRO while the qualifying loss climbs past EXHAUSTION, the SDNY filing, the SPV flow, the two-pocket coupon, the SEC sentence in amber, the bankruptcy-remoteness clauses, the trigger table, the 144A gate, the issuance records, the Swiss Re three-peat, the spread-vs-expected-loss cushion, the quiet Atlantic season, Verisk's AAL, the Mariah Re tranches and the reclassification, the three vendor models, the RETRACTED notice, the frozen cyber collateral, Ian's track and the four verdict stamps, the correlation band, the cycle, the fund concentration, the fee table, the fee eating the coupon, the benign year, the ETF cards, the steelman, the **Break-Even Card** and the end card
- **Original score composed by code** — "Barometric": 84 BPM in B with a Dorian raised sixth, felt Rhodes, Karplus-Strong plucked strings, a detuned string pad, sub bass and a brushed kit, with the *Illusion figure* (B → F#, then E → D → C#, never resolved) stated at the cold open, the turn and the steelman, and resolved only at the Card. Royalty-free, fully monetizable.
- **Headless renderer** — `tools/render.mjs` produces the MP4 on any Linux box (node-canvas + ffmpeg), no browser needed

---

## 1 · One-time setup

You need **Node.js 18+** and **Chrome or Edge** (for the browser studio), or just Node + ffmpeg for the headless renderer.

```
npm install
npm run dev
```

Open <http://localhost:3000> → **Prepare project** → **Render full MP4**.

If your network blocks the voice service, run from a home / phone-hotspot network for the voice step; lines are cached on disk and the video then renders 100% offline.

## 2 · The headless renderer

```
node tools/render.mjs --out film.mp4                        # the full film (voice → mix → frames → mp4)
node tools/render.mjs --preview 0 --seconds 40 --out hook.mp4   # the cold open only
node tools/render.mjs --from 0 --to 600000 --out part1.mp4  # a chunk (render chunks in parallel, then concat)
node tools/render.mjs --test --seconds 8 --out test.mp4     # estimate clock, no voice — a fast smoke test
```

Flags: `--fps 30` · `--scale 0.5` (half-res draft) · `--voice en-US-BrianMultilingualNeural` · `--rate -4` · `--crf 18` · `--captions off`.

## 3 · The music

The score is data (`src/lib/engine/score.ts`) rendered by the DSP voices in `audio.ts`:

```
node scripts/render-score.mjs          # renders public/beds/<mood>-<v>.wav (committed; re-run only after a score edit)
```

Nine moods track the acts — ledger · mechanism · record · erosion · trial · verdict · access · case · card — and the mix ducks the bed under speech, drops it to near-silence before every payoff line, and fires a paper tick on cuts, a glass ping on data landings, a swell on chapter cards and a distant thunder when the film enters the storm register.

## 4 · What's inside

```
src/lib/engine/script-data.ts   ← the complete script, 72 beats, registers + moods + packaging
src/lib/engine/theme.ts         ← the Storm Register design system (two registers, one token set)
src/lib/engine/presenter.ts     ← the Underwriter: rig, poses, IK, visemes
src/lib/engine/director.ts      ← draws any frame at any time (register blend, camera, layers)
src/lib/engine/scenes-*.ts      ← the 33 scenes
src/lib/engine/effects.ts       ← isobar field, rain, radar reveals, shockwaves, stamps, grain
src/lib/engine/textfx.ts        ← captions, masthead, source lines, chapter cards
src/lib/engine/charts.ts        ← editorial data primitives (tables, bars, lines, flow, documents)
src/lib/engine/score.ts         ← the 84 BPM score as data
src/lib/engine/audio.ts         ← the voices, the beds, the SFX and the mixer
src/lib/engine/timeline.ts      ← the audio-driven, frame-accurate edit decision list
src/lib/engine/encode.ts        ← WebCodecs H.264 + MP4 muxing for the studio
tools/render.mjs                ← the headless renderer
tools/frame-dump.mjs            ← evidence frames / contact sheets
```

## 5 · Evidence tools

```
node tools/frame-dump.mjs --list                             # every beat with its time and scene
node tools/frame-dump.mjs --scene host --nth 3 --out f.png   # one frame of a scene
node tools/beat-sheet.mjs 0.6 0 36                           # one frame per beat → /tmp/beat-sheet.png
node scripts/dev-sheet.mjs                                   # the presenter in every pose, both registers
```

*Educational content only — not investment, legal or tax advice.*
