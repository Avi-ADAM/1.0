# "הקוד: 3 ערבים. השיווק: ∞" — סרטון 9 במסמך הרעיונות

16.5 שניות, אנכי 1080×1920, 30fps. קהל: ויבקודרים (שבוע 5 בטבלת המעקב). קריינות: Adam על ElevenLabs v3,
כמו בשאר הסדרה. `narrate.py` מייצר את `assets/narration/n1–n4.mp3`, והזמנים של כל מילה כתובים בהערות ב-`seek`.

```bash
cd video-tutorials
node promo/render.mjs code-infinity            # -> out/promo/code-infinity.mp4
node promo/render.mjs code-infinity --stills --at=3.6,5.2,10.3,15.8
../../OpenMontage/.venv/Scripts/python.exe promo/code-infinity/narrate.py --force n3   # לייצר שורה אחת מחדש
```

תצוגה חיה: לפתוח את `index.html` בדפדפן, או `index.html?t=5` כדי לעצור על שנייה 5.

## סצנות

| זמן | מה רואים | קריינות |
|---|---|---|
| 0–5.5 | "שעות עבודה על האפליקציה שלך". הקוד: פס קטן, "3 ערבים ✓". השיווק: פס שגדל, יוצא מהמסך וממשיך (שבוע 1 → 48), ∞, "…עדיין לא נגמר" | "הקוד? שלושה ערבים." · "השיווק? ...עדיין לא נגמר." |
| 5.4–10.6 | משימה פתוחה "שיווק והשקה", תמורה: אחוזים ברקמה לפי שעות מאושרות. מיכל לוקחת אותה, "✓ שותפה ברקמה", ושני פסים: את: קוד · מיכל: שיווק | "אז פותחים לשיווק משימה ברקמה, ומי שלוקח אותה, נהיה שותף." |
| 10.5–16.5 | "תתחלקו בעבודה, / לא רק ברווח." · 1lev1 · 1lev1.com | "תתחלקו בעבודה, לא רק ברווח. אחד-לב-אחד." |

ממשיך ישר את `zero-users` (סרטון 8): אותו קהל, אבל כאן הצופה מקבל שותפה לעבודה ולא איש מכירות.

## לפני פרסום

- [ ] "3 ערבים", "שבוע 48" ומיכל הם המחשה
- [ ] קישור בתיאור: עמוד שמסביר איך מפרסמים משימה פתוחה ברקמה, לא סתם עמוד הבית

## English (`index.en.html`)

```bash
node promo/render.mjs code-infinity --lang en      # -> out/promo/code-infinity-en.mp4
../../OpenMontage/.venv/Scripts/python.exe promo/code-infinity/narrate.py --lang en --engine gemini   # -> assets/narration/en/
```

- **The name on screen is 1💗1, not 1lev1**; only the address button keeps `1lev1.com`. Spoken: "one love one".
- **Voice: Gemini TTS, Charon**, like the rest of the English series (see `drill/README.md`). `vol: 1.25` as in drill.
- **The layout is mirrored, not just translated:** labels and bars anchor left, and the marketing bar runs off the *right* edge with ∞ on the right.
- n3 is longer in English (5.3s), so S3 and n4 start at 11.0 instead of 10.6; the video stays 16.5s. Scene times follow the pauses (silencedetect), noted in the comments in `seek`.
- "3 evenings", "week 48" and Michal are illustration, as in Hebrew.
