# כניסה עם Google: הגדרה

כפתור "כניסה עם Google" במסך `/login`, **למי שכבר יש לו חשבון**. הוא לא פותח
חשבונות: הרשמה עוברת דרך ההסכמה (`/hascama`), ומי שאין לו חשבון מקבל הודעה
עם קישור להרשמה. ההתאמה היא לפי כתובת המייל ש-Google אימתה.

כל עוד המשתנים למטה לא מוגדרים, הכפתור לא מופיע.

## 1. ב-Google Cloud Console

1. **Google Auth Platform → Branding**: שם האפליקציה, מייל תמיכה, דומיין `1lev1.com`,
   קישור ל-`https://www.1lev1.com/privacy` ול-`https://www.1lev1.com/terms`.
2. **Audience**: ‏External, ואז **Publish app**. במצב Testing רק משתמשי בדיקה יכולים להיכנס.
3. **Clients → Create client → Web application**.
   **Authorized redirect URIs**, בדיוק כך:
   - `https://www.1lev1.com/login/google/callback`
   - `http://localhost:5173/login/google/callback` (פיתוח)

ההרשאות שמבוקשות הן `openid email` בלבד.

## 2. משתני סביבה

| איפה | מה |
|---|---|
| האתר: `~/api/.env` בשרת, ו-`.env` המקומי | `GOOGLE_LOGIN_CLIENT_ID`, `GOOGLE_LOGIN_CLIENT_SECRET` |
| ‏Strapi: ‏`~/app/.env` בשרת, ו-`.env` של 1.0b | `GOOGLE_LOGIN_CLIENT_ID` (אותו ערך, בלי הסוד) |

אלה משתנים נפרדים מ-`GOOGLE_CLIENT_ID` הישן שב-`.env`.

## 3. סדר הפריסה

קודם 1.0b (ה-route‏ `POST /api/auth/google-login`), אחר כך האתר. בסדר הפוך הכפתור
יופיע, והלחיצה תסתיים ב"הכניסה עם Google לא הושלמה".

את ספק Google המובנה של Strapi (Settings → Providers) להשאיר **כבוי**: הוא פותח חשבון
לכל מי שהוא לא מכיר, ועוקף את ההסכמה.

## איך זה עובד

`/login/google` → ‏Google → ‏`/login/google/callback` → ‏`/api/auth/google-login` → ‏Strapi.

- `state` ו-PKCE נשמרים בעוגייה חד-פעמית של 10 דקות (`src/lib/server/googleLogin.js`).
- ‏Strapi מאמת בעצמו את החתימה, הנמען והתוקף של ה-ID token
  (`1.0b/src/extensions/users-permissions/google-id-token.js`), ולכן אי אפשר לעקוף אותו דרך ה-proxy.
- חשבון שהמייל שלו עוד לא אושר, או חשבון חסום, נדחה כמו בכניסה עם סיסמה.
- הכפתור מוסתר בדפדפנים פנימיים של אפליקציות (פייסבוק, אינסטגרם), כי Google חוסמת בהם כניסה.
