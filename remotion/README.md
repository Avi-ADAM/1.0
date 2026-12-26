# 1💗1 Promo Video (Remotion)

A code-driven promotional video for **[1lev1.com](https://1lev1.com)** — the
consensus-based partnership platform. Built with [Remotion](https://remotion.dev)
so the video is fully versioned, editable and re-renderable.

## Quick start

```bash
cd remotion
npm install          # or: pnpm install / yarn
npm run dev          # opens Remotion Studio at http://localhost:3000
```

In the Studio you can scrub the timeline, tweak text/colors live, and preview
all three formats.

## Render

```bash
npm run render            # 1920x1080 landscape  -> out/promo-landscape.mp4
npm run render:vertical   # 1080x1920 reels      -> out/promo-vertical.mp4
npm run render:square     # 1080x1080 feed       -> out/promo-square.mp4
```

Requires Node 18+ and (for rendering) Chrome/Chromium, which Remotion installs
automatically on first render.

### Facebook reels (1080x1920)

```bash
npm run render:reels      # all three -> out/reels/*.mp4
npm run render:reel1      # one of them
```

| Composition | Topic |
| --- | --- |
| `Reel1-Drill` | The drill and the room: a standing rikma, or now and then through the concierge |
| `Reel2-Silence` | Silence is consent: the consent clock |
| `Reel3-Sales` | AI built the app, an open mission sells it |

The scenes are in `src/reels/`. `kit.tsx` holds what they share: colours, the safe
area under the Reels buttons, the headline (`Say`), the heart transition and the
end card. `props.tsx` holds the drawn objects. Everything that is said is also on the screen or
drawn, so the reels work without sound too.

**The narration sets the pace.** A scene lasts as long as its line (`sceneFor` in `voice.tsx`), and
headline words and props come in on the word that names them (`line.w[i]`). The files:

| File | What |
| --- | --- |
| `public/<reel>/lines.js` | The spoken lines. `he` is the screen's text, `he_say` how it is read aloud |
| `public/<reel>/assets/voice/he/*.mp3` | The recordings: Adam, ElevenLabs v3, the voice of the series |
| `public/<reel>/*.mp3` | The same, pauses capped and tempo applied; this is what plays |
| `src/reels/voice.json` | Length of each line and start of each word, written by `fit-voice.py` |

To change a line, edit `lines.js`, record it, fit it, render:

```bash
PY=../../OpenMontage/.venv/Scripts/python.exe
(cd ../video-tutorials && $PY promo/_reel/voice.py ../../remotion/public/reel1-drill --lang he s4)
$PY fit-voice.py           # all three reels, about 40 s; TEMPO is at its top
npm run render:reel1
```

The mp3 files are not in git (`*.mp3` is ignored), so after a clone run `voice.py` for each reel
first: about 820 characters of the free 10,000 a month. Every take is a little different, so
`fit-voice.py` has to follow. A reel has to stay under 25 s.

## Structure

| File | Role |
| --- | --- |
| `src/Root.tsx` | Registers the three compositions (landscape / vertical / square) |
| `src/Promo.tsx` | Assembles the 5 scenes with transitions + optional music |
| `src/theme.ts` | Brand tokens (colors, gold gradient, Rubik font) from the live site |
| `src/components.tsx` | Reusable bits: `Background`, `Wordmark`, `GoldText`, `FeatureCard` |
| `src/scenes/Logo.tsx` | Scene 1 — logo reveal |
| `src/scenes/Hook.tsx` | Scene 2 — the pain-point hook |
| `src/scenes/Concept.tsx` | Scene 3 — the "Rikma" / consensus animation |
| `src/scenes/Features.tsx` | Scene 4 — four headline features |
| `src/scenes/CTA.tsx` | Scene 5 — call to action + URL |

## Customizing

- **Text / wording** → edit the relevant `src/scenes/*.tsx`. All copy is Hebrew (RTL).
- **Colors** → `src/theme.ts`.
- **Timing** → `SCENES` array in `src/Promo.tsx` (durations in frames @ 30fps).
- **Music** → drop a track at `remotion/public/music.mp3` and set `WITH_MUSIC = true`
  in `src/Promo.tsx`.
- **Real screenshots** → drop images in `remotion/public/` and use Remotion's
  `<Img src={staticFile('shot.png')} />` inside a scene to show the actual product.

## Where this came from

This project lives alongside the main 1💗1 SvelteKit app but is **independent**
(its own `package.json`). The plan and storyboard are in
[`../docs/done/REMOTION_PROMO_PLAN.md`](../docs/done/REMOTION_PROMO_PLAN.md).
