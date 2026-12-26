# הרילסים הקומיים — תשתית משותפת

הרילסים מחלקים ב', ג' ו-ד' ב-`VIDEOS_TO_PREPARE.md` (R1–R3, C1–C7, G1–G6) מופקים כאנימציה בסגנון הסדרה, בלי שחקנים:
כל דמות היא פרצוף בטבעת צבעונית, הטקסט שלה צרוב ככתובית מילה אחר מילה, ולכל דמות קול משלה.
עברית ואנגלית נבנות מאותם קבצים בדיוק.

| קובץ | מה |
|---|---|
| `kit.js` | מנוע: `Reel.plan([...beats])` נותן לכל קטע התחלה וסוף לפי אורך הקול שלו, `Reel.run(render)` מגדיר `window.seek` ל-`render.mjs` |
| `kit.css` | פלטה, ראש מדבר (`.head`), כתובית (`.sub`), טלפון, כרטיס סיום |
| `voice.py` | `lines.js` → `assets/voice/<lang>/<id>.mp3` + `timing.js` |
| `sheet.py` | גיליון סטילס לבדיקה מהירה |

כל רילס בתיקייה משלו: `lines.js` (כל משפט מדובר בשתי השפות + `STR` לטקסטים שעל המסך), `scene.js`, `style.css`,
ו-`index.html` / `index.en.html` שהם מעטפת דקה (רק `lang`/`dir` והנתיב ל-`timing.js` שונים).

```bash
cd video-tutorials
PY=../../OpenMontage/.venv/Scripts/python.exe
$PY promo/_reel/voice.py r1-240 --lang he           # קולות שחסרים בלבד
$PY promo/_reel/voice.py r1-240 --lang en p3b       # שורה אחת מחדש
node promo/render.mjs r1-240                        # -> out/promo/r1-240.mp4
node promo/render.mjs r1-240 --lang en              # -> out/promo/r1-240-en.mp4
node promo/render.mjs r1-240 --stills --at=2,8,20 && $PY promo/_reel/sheet.py out/promo/r1-240
```

## קולות

- **קריין:** Adam ב-ElevenLabs v3 בעברית, Gemini Charon באנגלית — כמו בשאר הסדרה.
- **דמויות:** ב-R1/R3/C2 — קולות Gemini TTS עם הנחיית משחק (`style`). מ-C1 ואילך — קולות ברירת המחדל של ElevenLabs v3
  (`"engine": "eleven", "voice": <id>`), שפתוחים במפתח החינמי (George, Charlie, Brian, Daniel, Will, Matilda, Jessica, Sarah…;
  Rachel/Domi/Josh/Sam/Aria מחזירים 402). ב-`*_say` אפשר תגיות v3 כמו `[flatly]`, `[laughs]`. המכסה החינמית: 10,000 תווים בחודש.
- **Gemini נפל ל-27/11 אחה״צ** (כל קריאה נתקעת). `--narrator-eleven` מקריין את האנגלית ב-Adam במקום Charon —
  כך יצאו C1/C4/C5 באנגלית. כש-Gemini חוזר: למחוק את `assets/voice/en/{vo,end}.mp3` ולהריץ `voice.py <name> --lang en` רגיל.
- `tempo` (לקול או לשורה) מאיץ את הקובץ המוגמר — Gemini משחק את ההפסקות בנדיבות, ורילס הוא 30 שניות.
  `timing.js` זוכר את הטמפו שכבר הוחל, כך ששינוי שלו לא מצטבר.
- כל קובץ מנורמל ל-‎-16 LUFS, כדי ש-ElevenLabs ו-Gemini יישבו באותה עוצמה.
- קריאה ל-Gemini לפעמים נתקעת: כל ניסיון מקבל 75 שניות, ויש שלושה ניסיונות.
  **הסיבה, לפחות ב-25/12/2026: מכסת החינם היא 10 קריאות ביום לכל מודל TTS**, והספרייה מחכה בשקט במקום להחזיר 429. המכסה מתחדשת ב-10:00 בבוקר (חצות בקליפורניה).
- **G1–G6:** חלק מהדמויות ב-Gemini וחלק ב-ElevenLabs, לפי מה שיצא ברור (ב-`voices` אפשר לתת לדמות קול אחר בכל שפה: `{"he": …, "en": …}`). הקריין באנגלית הוא Charon ב-G2, ו-Adam בחמשת האחרים.
- **בדיקת מילים:** `faster-whisper` מותקן ב-venv של OpenMontage. כדאי לתמלל כל שורה בעברית אחרי ההקלטה: "עשר" ו"תו" יצאו לא ברורות ב-ElevenLabs.
- עד שלשורה יש קול, האורך שלה מוערך לפי הטקסט, כך שאפשר לבדוק את התמונה גם בלי קול.

## פגישות זהב (G1–G6): המסך האמיתי

ב-`gm/` יש שכבה דקה מעל `kit.js`, לרילסים שמראים את `meetings.1lev1.com`:

| קובץ | מה |
|---|---|
| `gm/shoot.mjs` | מצלם את המסכים מהאתר האמיתי (`../magik-meetings`, צריך להיות ליד המאגר הזה) אל `g*/assets/screen/<lang>/`: תמונות + `screens.js` עם המיקום של כל כפתור |
| `gm/stage.mjs`, `gm/seal.mjs` | הבמה: האתר רץ מקומית מול שרת מדומה בזיכרון, עם שעון שאפשר להזיז. שום דבר לא מגיע ל-Strapi החי |
| `gm/card.mjs`, `gm/card/` | הכרטיס האמיתי של הצעת משאב מ-1lev1 (`rektom.svelte`), לבדו ובלי שרת (G6) |
| `gm/gm.js`, `gm/gm.css` | בסצנה: טלפון שמחליף מסכים, מצלמה, לחיצות והדגשות (`GM.play`), התראה, כרטיס סיום בזהב |
| `gm/sfx.py` | הצלילים הקצרים (`gm/sfx/*.mp3`, לא ב-git) |

```bash
node promo/_reel/gm/shoot.mjs g3-forgot g6-candidate   # לצלם שוב כשהאתר משתנה; בלי שמות: הכול
$PY promo/_reel/gm/sfx.py               # פעם אחת, אחרי clone
```

## מה צריך לבדוק באוזן לפני פרסום

עברית של Gemini: מבטא, הטעמות, ושמות מספרים (`he_say` מנקד או כותב במילים כשצריך).
