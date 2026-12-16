# 1lev1 Timer — Chrome extension

A toolbar button for the mission timer: one click shows whether a timer runs,
starts one on any mission you hold, stops it, or switches missions.

- **Icon:** a gold heart with the session length on a green badge while a
  clock runs; a grey outline when none does; `!` when the browser is not
  signed in to 1lev1.
- **Shortcut:** `Alt+Shift+T` stops what runs, or starts the mission you
  started last (change it at `chrome://extensions/shortcuts`).
- **Hours** count once you save the timer on the site, exactly as with the
  site's own timer button. The extension only starts and stops the clock.

## How it talks to 1lev1

`GET` / `POST /api/timer-widget` (`src/routes/api/timer-widget/+server.ts`)
with the member's own session cookie. Chrome attaches it because the extension
holds host permission for `1lev1.com`; the extension never reads or stores it.
Start and stop run through the site's own `startTimer` / `stopTimer`, so the
open site tabs update over realtime as they do for any other click.
Starting while another mission's clock runs needs an explicit switch.

## Install

From the Chrome Web Store:
<https://chromewebstore.google.com/detail/1lev1-timer/kmdneolgcggehemdphnpifedoojegpph>.
The site invites members to it on `/download`, the timers pages, a mission's
own page and the homepage footer — all through
`src/lib/components/timers/ChromeTimerInvite.svelte`, with the address in
`src/lib/timers/chromeExtension.js`.

### Unpacked, for development

1. `chrome://extensions` → turn on **Developer mode**.
2. **Load unpacked** → choose this folder (`extensions/chrome-timer`).
3. Pin the 1lev1 Timer button from the puzzle-piece menu.

The endpoint must be deployed on the site you point it at.
**Options** sets the address, which defaults to `https://www.1lev1.com`. Use it
only for a development server such as `http://localhost:5173`, and Chrome asks
for permission to that address.

## Chrome Web Store

Everything the store asks for is in [`store/LISTING.md`](store/LISTING.md):
the listing text (English and Hebrew), the single-purpose and permission
justifications, the data-usage answers and the privacy URL
(`https://www.1lev1.com/privacy#extension`, the `extension` section of
`src/routes/privacy`).

- **Upload:** `node extensions/chrome-timer/store/pack.mjs` →
  `extensions/chrome-timer/dist/1lev1-timer-<version>.zip`. It packs only what
  the extension runs and refuses when a locale lacks a key `en` has.
- **Images:** `node extensions/chrome-timer/store/build-assets.mjs` renders the
  1280×800 screenshots and the promo tiles from the real popup with invented
  sample missions, into `store/assets/`.
- **Icons:** `icons/icon{16,32,48,128}.png`, cut from `static/coin-logo.png`.
  The toolbar heart is still drawn at runtime.
- **Languages:** all seven of the site's — `he`, `en`, `ar`, `ru`, `es`, `fr`,
  and Chinese as `zh_CN` (Chrome's code for it).
- **A new version:** bump `version` in `manifest.json`, pack, upload.
