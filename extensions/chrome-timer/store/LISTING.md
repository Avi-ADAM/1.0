# Chrome Web Store submission — 1lev1 Timer & Availability

Everything the Developer Dashboard asks for, in the order it asks. Copy each
block into its field. Images are in `store/assets/` (rebuild with
`node extensions/chrome-timer/store/build-assets.mjs`); the upload is
`dist/1lev1-timer-<version>.zip` (`node extensions/chrome-timer/store/pack.mjs`).

Dashboard: <https://chrome.google.com/webstore/devconsole>

---

## 1. Package

**Deploy the site first.** Version 1.1.0 reads `/api/meeting-widget`, and the
privacy page must already describe the meeting half when a reviewer opens it.
Against a site without the endpoint the extension works as a timer only.

Upload `dist/1lev1-timer-1.1.0.zip`. It asks for no permission that 1.0.0 did
not have, so Chrome updates everyone who has it without disabling it.

The name, short description and icon come from the zip (`_locales/*/messages.json`
→ `extName`, `extDescription`), in all nine languages.

## 2. Store listing

**Category:** Productivity → Workflow & Planning
**Language (default):** English. Add Hebrew as a second listing language (text below).

### Description — English

```
Your 1lev1 status on the Chrome toolbar: which mission your timer is running on, and
whether you are free for a meeting.

YOUR TIMER

One click shows whether a timer is running, and on which mission. From the same
popup you can start a timer on any mission you hold in your rikmas, stop it, or
switch to another mission — the running clock is stopped first, after you confirm.

• A gold heart with the session length on the toolbar while a clock runs, a grey
  outline when none does.
• Many missions? Search the list by mission or rikma name.
• Keyboard shortcut Alt+Shift+T: stops what runs, or starts the mission you used last.

FREE FOR A MEETING

One switch says you are free for the meetings you take part in, for as long as you
choose: half an hour to twelve hours. The other participants are told, and it switches
off by itself when the time is up.

• A green dot on the toolbar icon while you are available.
• Your meetings, with who is available now. A click opens the meeting on 1lev1.
• A red mark when someone started a meeting and is waiting for you to join.

GOOD TO KNOW

• Stays in step with the site: what changes on 1lev1, in another tab or on another
  device, shows up here within a few minutes, and within one while a clock runs or you
  are available.
• Speaks Hebrew, English, Arabic, Russian, Spanish, French, Chinese, Hindi and
  Japanese, following your browser's language.

Hours count once you save the timer on the site, exactly as with the site's own
timer button. The extension only starts and stops the clock.

You need a 1lev1 account and to be signed in to 1lev1 in this browser. The extension
uses that sign-in; it never asks for, reads or stores your password or cookie.

What is 1lev1? A platform for consensual partnerships ("rikmas"), where the work,
resources and money each partner brings turn into a share of the partnership.
https://www.1lev1.com
```

### Description — Hebrew

```
המצב שלך ב-1lev1 בסרגל הכלים של כרום: על איזו משימה הטיימר רץ, והאם יש לך זמינות לפגישה.

הטיימר שלך

לחיצה אחת מראה אם טיימר רץ, ועל איזו משימה. מאותו חלון אפשר להפעיל טיימר על כל
משימה שבביצוע אצלך ברקמות שלך, לעצור אותו, או לעבור למשימה אחרת - הטיימר הרץ
נעצר קודם, אחרי אישור שלך.

• לב זהוב ואורך הסשן בסרגל כשטיימר רץ, מתאר אפור כשלא.
• הרבה משימות? אפשר לחפש ברשימה לפי שם המשימה או הרקמה.
• קיצור מקלדת Alt+Shift+T: עוצר את מה שרץ, או מפעיל את המשימה האחרונה.

זמינות לפגישה

מתג אחד מפעיל את הזמינות שלך בכל הפגישות שלך, לזמן שבוחרים: מחצי שעה ועד 12 שעות.
שאר המשתתפים מקבלים הודעה, והזמינות נכבית לבד כשהזמן נגמר.

• נקודה ירוקה על הסמל בסרגל כל עוד הזמינות פעילה.
• הפגישות שלך, ומי זמין בהן עכשיו. לחיצה פותחת את הפגישה ב-1lev1.
• סימן אדום כשפגישה מתחילה ומחכים לך בה.

כדאי לדעת

• מסונכרן עם האתר: מה שמשתנה ב-1lev1, בלשונית אחרת או במכשיר אחר, מופיע כאן תוך
  כמה דקות, ותוך דקה כשטיימר רץ או כשהזמינות פעילה.
• מדבר עברית, אנגלית, ערבית, רוסית, ספרדית, צרפתית, סינית והינדי, לפי שפת הדפדפן.

השעות נספרות אחרי ששומרים את הטיימר באתר, בדיוק כמו בכפתור הטיימר של האתר עצמו.
התוסף רק מפעיל ועוצר את השעון.

צריך חשבון ב-1lev1 והתחברות ל-1lev1 בדפדפן הזה. התוסף משתמש בהתחברות הזו; הוא
אף פעם לא מבקש, קורא או שומר את הסיסמה או את העוגייה שלך.

מה זה 1lev1? פלטפורמה לשותפויות בהסכמה ("רקמות"), שבה העבודה, המשאבים והכסף
שכל שותף מביא הופכים לחלק בשותפות.
https://www.1lev1.com
```

### Graphic assets

| Field | File |
|---|---|
| Store icon (128×128) | `icons/icon128.png` |
| Screenshots (1280×800, up to 5) | `store/assets/screenshot-1-running.jpg`, `-2-start`, `-3-switch`, `-4-available`, `-5-hebrew` |
| Small promo tile (440×280) | `store/assets/promo-small-440x280.jpg` |
| Marquee promo tile (1400×560, optional) | `store/assets/promo-marquee-1400x560.jpg` |

The screenshots show invented sample missions, meetings and rikmas, not a real member's data.

### Additional fields

- **Official URL:** `https://www.1lev1.com` (needs the domain verified in Google
  Search Console under the publisher account, otherwise leave "None")
- **Homepage URL:** `https://www.1lev1.com`
- **Support URL:** `https://www.1lev1.com/support`
- **Mature content:** No

## 3. Privacy practices

### Single purpose

```
Show and set the user's own working status on 1lev1 from the browser toolbar: which mission their timer is running on, and whether they are available for a meeting.
```

### Permission justifications

**storage**
```
Keeps the last timer and meetings state read from 1lev1 (so the toolbar badge can tick between reads without flickering), the id of the mission the user started last (for the keyboard shortcut), how long the user last chose to be available, and the 1lev1 address if the user changed it in Options. Nothing else is stored.
```

**alarms**
```
A one-minute alarm updates the elapsed time on the toolbar badge and re-reads the timer and availability state from 1lev1, so what the user changed on the site or on another device, and a meeting that is waiting for them, appear in the toolbar.
```

**Host permission (https://1lev1.com/*, https://*.1lev1.com/*)**
```
The extension's only server is 1lev1. It calls two 1lev1 endpoints: /api/timer-widget, to read the user's missions and timer state and to start or stop the timer, and /api/meeting-widget, to read the user's meetings and to switch their availability on or off. The host permission lets Chrome attach the user's existing 1lev1 sign-in to these requests; the extension never reads or stores the cookie.
```

**Optional host permission (http://localhost/*, http://127.0.0.1/*)**
```
Requested only if a developer points the extension at a local 1lev1 development server in Options; Chrome asks the user at that moment. Not used otherwise.
```

**Remote code:** No, I am not using remote code. (All JavaScript is in the package; the extension only fetches JSON from 1lev1.)

### Data usage

Tick these three — disclosing a little more than strictly needed is safe, less is a rejection:

- [x] **Website content** — the popup shows the mission names, rikma names and
  timer state it receives from 1lev1, and the names of the user's meetings.
- [x] **User activity** — the timer clicks and the availability switch are sent to 1lev1.
- [x] **Personally identifiable information** — the popup shows the names of the
  participants who are available now, as the meetings page does. They are kept only
  until the browser closes (`storage.session`).

Leave the rest unticked: health, financial
and payment, authentication information (the extension uses the existing browser
session and never sees credentials), personal communications, location, web history.

Certify all three:

- [x] I do not sell or transfer user data to third parties, outside of the approved use cases
- [x] I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- [x] I do not use or transfer user data to determine creditworthiness or for lending purposes

### Privacy policy URL

```
https://www.1lev1.com/privacy#extension
```

(The `extension` section of the site's privacy page, in all nine languages —
it must be deployed before you submit.)

## 4. Distribution

- **Visibility:** Public (or Unlisted for a first round with members only).
- **Regions:** All regions.
- **Pricing:** Free.

## 5. Test instructions (for the reviewer)

The reviewer needs a 1lev1 account with at least one mission in progress and at
least one meeting, or the popup will only say that there are none. Create a test
member on the production site with a mission they hold and a meeting they opened,
and put its sign-in in this field:

```
1. Sign in at https://www.1lev1.com/login with the test account below.
2. Click the extension's toolbar button: the popup lists the account's missions.
3. Click Start on a mission: the toolbar icon turns into a gold heart with the elapsed minutes. Click Stop to stop it.
4. Alt+Shift+T toggles the same timer.
5. Under "Free for a meeting", choose a time and turn the switch on: a green dot appears on the toolbar icon. Turn it off again: the dot goes.
6. Click a meeting in the list: it opens on meetings.1lev1.com.
Test account: <email> / <password>
```

## Before each new version

1. Bump `"version"` in `manifest.json` (the store refuses a version it has seen).
2. `node extensions/chrome-timer/store/pack.mjs` and upload the new zip under
   **Package → Upload new package**.
3. If the screenshots changed: `node extensions/chrome-timer/store/build-assets.mjs`,
   then replace them under **Store listing**.
4. Go over **Store listing** and **Privacy practices** against this file, then
   **Submit for review**. The live version stays up until the new one is published.
   Clearing the checkbox in the confirmation dialog holds the approved version
   until you publish it yourself, within 30 days.

## After 1.1.0 is approved

The site still invites members to a timer only (`chromeTimer.json`, `guide.json` and
`howto.json` in `src/lib/translations/*/`), so that it promises nothing the store does
not have yet. Add the availability switch there once the new version is live.
