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

## Install (unpacked, for now)

1. `chrome://extensions` → turn on **Developer mode**.
2. **Load unpacked** → choose this folder (`extensions/chrome-timer`).
3. Pin the 1lev1 Timer button from the puzzle-piece menu.

The endpoint must be deployed on the site you point it at.
**Options** sets the address, which defaults to `https://www.1lev1.com`. Use it
only for a development server such as `http://localhost:5173`, and Chrome asks
for permission to that address.

## Before the Chrome Web Store

- Proper icons at 16/32/48/128 (the toolbar icon is drawn at runtime; only the
  128 listing icon is a file, copied from `plugins/1lev1/assets/icon.png`).
- A store listing and privacy text: the extension sends nothing but the
  start/stop clicks to 1lev1 and keeps only the last state and the last
  mission id in Chrome storage.
- More locales: `_locales/he` and `_locales/en` exist; the site's other five
  (`ar`, `ru`, `es`, `fr`, `zh`) fall back to English.
