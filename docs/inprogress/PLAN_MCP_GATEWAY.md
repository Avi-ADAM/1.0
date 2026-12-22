# PLAN_MCP_GATEWAY: חיבור MCP אחד לכל אתרי 1lev1, ושער נפרד לכל אתר

> **מצב לפי בדיקה מול הקוד והפרודקשן, 2026-12-22:** G2–G3 בנויים ונפרסו: `/api/mcp/tower` עונה בפרודקשן. **נשאר:** G1 (`surfaces` על מפתח; השער כבר קורא את השדה, אבל אין איפה לבחור אותו), G4–G6.

<!-- -->

> סטטוס: G2 ו-G3 נבנו (2026-12-04). הכלים ב-Ivory-Tower `src/lib/server/mcp/`; כאן הם מוגשים מ-`/api/mcp/tower` (`src/lib/server/tower/`, bundle ב-`vendor/` שנבנה ב-`npm run tower:sync`). חסר: `TOWER_DATABASE_URL` ב-VPS, כתובת ה-Neon של האתר (pooled, ‏`sslmode=require`). הקישורים חזרה הולכים ל-`IVORY_TOWER_URL` (ברירת מחדל `https://ivory-tower.1lev1.com`), אותה הגדרה שלשונית הספרייה במוח קוראת. עד G1, מפתח לא-מוגבל (כל חיבור MCP) מגיע גם למגדל השן; מפתח שמוגבל לרקמות או לפעולות לא.
> נוגע ב: `src/routes/api/mcp/`, `src/lib/server/mcp/toolManifest.ts`, `src/lib/server/oauth/`,
> `src/lib/server/apiKeys.ts`, ובריפו `Ivory-Tower` (מגדל השן).

## 0. הבעיה

יש היום כמה אתרים שכולם רצים על אותו חשבון 1lev1: 1lev1 עצמו, מגדל השן, הפגישות
(magik-meetings) והקונצנזוס. אנחנו רוצים לתת שני דברים בבת אחת:

1. **מי שמשתמש בכל האתרים** מחבר ל-Claude **שרת אחד**. בתוך השרת הכלים מחולקים
   לאזורים ("עכשיו אני במגדל השן"), כך שהמודל לא רואה 150 כלים מעורבבים.
2. **מי שרוצה רק את מגדל השן** מחבר כתובת אחת ומקבל רק את הכלים של מגדל השן. הוא
   מתחבר עם חשבון 1lev1 ולא נתקל בשום דבר אחר מ-1lev1.

## 1. ההחלטה: הכל רץ ב-VPS, מתוך ה-MCP של הריפו הזה

ה-MCP רץ היום ב-`api.1lev1.com` (VPS, ‏`sveltekit-api`) ולא ב-Vercel, בגלל ה-timeout
של Vercel על פעולות שרת ארוכות. האתר של מגדל השן רץ ב-Vercel. לכן `/api/mcp` בתוך
מגדל השן עצמו היה מחזיר את הבעיה הזאת, ובנוסף היה מוסיף משאב OAuth שני ופריסה שנייה
שצריך לתחזק.

| כתובת | מה היא מגישה |
|---|---|
| `https://api.1lev1.com/api/mcp` | השער: כל האזורים, עם בחירת אזור (§5) |
| `https://api.1lev1.com/api/mcp/tower` | רק מגדל השן |
| `https://api.1lev1.com/api/mcp/meetings`, `/consensus` | בהמשך, לפי אותה תבנית (§8) |

**אבל הכלים של מגדל השן נשארים בריפו של מגדל השן.** ב-`docs/MODEL.md` שם (§1.1) הוחלט
שמגדל השן הוא אתר נפרד, כי העיקרון שלו הפוך לשלנו: אין "שתיקה היא הסכמה", ואין
הכרעה. לכן הלוגיקה לא מועתקת לכאן. מגדל השן מייצא **חבילה** עם המודל, ה-repo,
בדיקות הגישה והגדרות הכלים (§4). ה-VPS רק מריץ אותה.

### חלופות שנפסלו

| חלופה | למה לא |
|---|---|
| `ivory-tower.1lev1.com/api/mcp` ב-Vercel | timeout, משאב OAuth שני, ושני מקומות שבהם מגדירים MCP |
| ה-VPS קורא ל-API של מגדל השן ב-Vercel ב-HTTP | עוד קפיצה ברשת, ומגדל השן צריך בגלל זה אימות Bearer משלו. נשאר כגיבוי אם החבילה לא תעבוד |
| לכתוב את הכלים של מגדל השן מחדש בתוך 1.0main | שני עותקים של `repo.ts`, ומישהו בעתיד יחבר `restime` לטיעון |

## 2. זהות והרשאות: OAuth אחד, ‏scope לכל אזור

‏1lev1 נשאר ספק הזהות היחיד, וה-access_token הוא עדיין מפתח API (`src/routes/oauth/token`).
מה שמשתנה:

- **scope לכל אזור:** `mcp` (הקיים, כלומר 1lev1 עצמו), `tower`, `meetings`, `consensus`.
  `scopes_supported` ב-`oauth/metadata.ts` ו-`challenge.ts` מפרסמים את כולם.
- **המפתח זוכר את האזורים שאושרו לו:** נוסף שדה `surfaces` לצורת האובייקט של
  `scopes` ב-`apiKeys.ts`, ליד `projects` ו-`ops`. **מפתח בלי `surfaces` (כל מפתח
  שקיים היום) = ‏`['lev']` בלבד.** ברירת המחדל סגורה: מפתח ישן לא מקבל גישה למגדל
  השן בשקט.
- **מסך האישור** (`oauth/authorize`) מראה לכל scope שורה משלו, למשל "מגדל השן: לקרוא
  ולכתוב במפות שלך".
- **כל נתיב בודק רק את האזור שלו:** `/api/mcp/tower` דוחה מפתח בלי `tower` עם 401
  ו-`WWW-Authenticate` שמבקש `scope="tower"`. `/api/mcp` מגיש רק את האזורים שיש
  במפתח. מפתח שאושר רק למגדל השן לא מגיע לכלים של כסף, מכירות והצבעות.
- **RFC 9728:** לכל נתיב יש מסמך `oauth-protected-resource` עם סיומת נתיב משלו
  (`.well-known/oauth-protected-resource/api/mcp/tower`), שמכריז על ה-scope שלו.
  כך Claude מבקש רק את ההרשאה הנחוצה.
- **התנגשות נתיבים:** כבר קיים `/api/mcp/[apiKey]`. ב-SvelteKit נתיב סטטי גובר על
  נתיב עם פרמטר, לכן `tower` ושאר שמות האזורים נשמרים כשמות סגורים. צריך בדיקה
  שמוודאת שאף מפתח שהונפק לא יכול לקבל שם כזה.

## 3. הכלים במניפסט: אזור וקידומת

- `McpManifestEntry` מקבל `surface: 'lev' | 'tower' | 'meetings' | 'consensus'`. ברירת
  המחדל היא `lev`, כך שכל השורות הקיימות לא משתנות.
- **שמות עם קידומת** לכלים של אתרי האחות: `tower_createNode`, `tower_getTree` וכן
  הלאה. ככה המודל מבין מהשם לאיזה אתר כל כלי שייך, גם כשהוא רואה את כל הכלים. השמות
  של 1lev1 לא משתנים, כדי לא לשבור מחברים קיימים.
- **כלים משותפים** (`surface: 'core'`): `howToConnect`, "מי אני", "הרקמות שלי". הם
  מופיעים בכל נתיב.

## 4. החבילה של מגדל השן

מגדל השן מייצא נקודת כניסה, למשל `ivory-tower/mcp`, שמכילה רק קוד שרת טהור:

```ts
export interface TowerToolDef {
  name: string;               // בלי הקידומת; השער מוסיף tower_
  title: string;
  tier: 'read' | 'write' | 'prepare';
  description: string;
  inputSchema: JSONSchema;    // במגדל השן אין zod; השער ממיר
  run(ctx: TowerCtx, input: unknown): Promise<unknown>;
}
export interface TowerCtx {
  db: Db;                                   // Postgres של מגדל השן
  user: { levId: string; name: string };    // ממפתח ה-API, לא מהדפדפן
  myRikmaIds(): Promise<string[]>;          // בשביל readableSpace/writableSpace
  bridge: RikmaBridge;                      // openMission/startProcess בשם החבר/ה
}
export const towerTools: TowerToolDef[];
```

- **כל כלי עובר דרך `repo.ts` ו-`readableSpace`/`writableSpace`**, כמו כל טופס באתר.
  רק מי שכתב צומת עורך אותו, אין מחיקה, ואין ספירת קולות. החבילה היא המקום היחיד
  שבו הכללים האלה ממומשים.
- **רשימת הכלים הראשונה:**
  - קריאה: `listSpaces`, `getSpace`, `getTree`, `getNode`, `getDocument`, `listRevisions`
  - כתיבה: `createNode`, `linkNodes`, `reviseNode`, `insertBetween`, `synthesize`,
    `setInquiryStatus`, `setStance`, `addBlock`, `moveBlock`
  - הכנה (`prepare`): `openMissionFromNode`, `startProcessFromNode`. ברקמה עם יותר
    מחבר אחד הם פותחים pendm, ושם הרקמה מחליטה. מגדל השן לא מחליט.
- **מה 1.0main מספק לחבילה:**
  - `db`: pool של `pg` ל-`TOWER_DATABASE_URL`, אותו Postgres שהאתר ב-Vercel משתמש בו.
  - `user`: מתוך המפתח המאומת. משתמש עם `levId` נוצר ב-`upsertLevUser`, בדיוק כמו
    בהתחברות דרך האתר.
  - `myRikmaIds`: מתוך הנתונים שכבר יש כאן, בלי קריאת HTTP ל-whoami.
  - `bridge`: קורא ל-`actionService.executeAction('createMission' | 'createProcess', …)`
    עם context של המשתמש. זה אותו נתיב והרשאות (`projectMember`) שהגשר של מגדל השן
    עובר דרכם היום ב-HTTP.
- **הסכמה של ה-DB שייכת למגדל השן:** רק הפריסה של מגדל השן מריצה את `schema.sql`.
  החבילה מייצאת `SCHEMA_VERSION`, וטבלה `schema_version` ב-DB מחזיקה את הגרסה
  שרצה בפועל. אם יש אי-התאמה, השער לא מגיש את הכלים של מגדל השן ומחזיר הודעה ברורה.
  זה עדיף על לכתוב ל-DB שלא מכיר את העמודות.
- **הפצה:** תלות git מנועצת ל-commit
  (`"ivory-tower": "github:Avi-ADAM/Ivory-Tower#<sha>"`), עם `dist` בנוי, או `file:`
  בפיתוח מקומי. שדרוג = עדכון ה-sha ופריסה מחדש של ה-VPS.

## 5. בחירת אזור בשער (`/api/mcp`)

- **המצב הרגיל, `focus`:** בתחילת חיבור מוצגים הכלים המשותפים, כלי `focus(surface)`,
  ו**הכלים של אזור ברירת המחדל** (`lev`, או האזור האחרון שהמשתמש בחר, שנשמר על
  המפתח). קריאה ל-`focus("tower")` מחליפה את הרשימה לכלים של מגדל השן ושולחת
  `notifications/tools/list_changed`.
- **גיבוי, `all`:** לקוח שלא מתעדכן כשהרשימה משתנה מקבל את כל הכלים של כל האזורים
  שאושרו, עם הקידומות. ‏Claude Code ו-claude.ai כבר טוענים כלים לפי הצורך כשיש
  הרבה מהם, כך שקידומת ותיאור טוב חשובים יותר מכמות הכלים.
- המצב נקבע ב-`MCP_FOCUS_MODE=focus|all`. ברירת המחדל היא `all` עד שבדיקת G0 תעבור.

## 6. מה לא משתנה

- הנתיבים `/api/mcp` ו-`/api/mcp/[apiKey]` ממשיכים לעבוד כמו היום בשביל מפתחות
  קיימים, עם הכלים של 1lev1 בלבד.
- האתר של מגדל השן ב-Vercel ממשיך להתחבר עם עוגיית ה-`jwt` המשותפת ו-whoami. החבילה
  לא מחליפה את האתר, היא רק דלת נוספת לאותם נתונים.
- `guard.ts` ו-`audit.ts` עוטפים גם את הכלים של מגדל השן. כל קריאה נרשמת עם האזור שלה.

## 7. שלבים

| שלב | איפה | מה | פריסה |
|---|---|---|---|
| **G0** | בדיקה | האם claude.ai, ‏Claude Desktop ו-Claude Code מתעדכנים ב-`tools/list_changed` באמצע שיחה? האם `MCPServer` של Mastra מאפשר רשימת כלים שונה לכל session? התשובות קובעות את §5 | — |
| **G1** | 1.0main | `surface` במניפסט, `surfaces` על המפתח (ריק = `['lev']`), ‏scopes ב-metadata, ב-challenge ובמסך האישור, ובדיקות ל-fail-closed | VPS |
| **G2** | Ivory-Tower | חילוץ `towerTools` ו-`TowerCtx`, ‏`schema_version`, בדיקות לכל כלי מול PGlite (כולל: מי שלא כתב צומת לא עורך אותו, ומרחב `members` מחזיר 404) | Vercel (מגדל השן) |
| **G3** | 1.0main | `/api/mcp/tower` עם `.well-known` משלו, תלות בחבילה, `TOWER_DATABASE_URL` ב-VPS. בסוף השלב הזה יש מחבר שעובד למי שרוצה רק את מגדל השן | VPS |
| **G4** | 1.0main | הכלים של מגדל השן גם ב-`/api/mcp` עם הקידומת, ו-`focus` אם G0 עבר | VPS |
| **G5** | Ivory-Tower | עמוד "חיבור ל-Claude" במגדל השן, שמפנה ל-`api.1lev1.com/api/mcp/tower` | Vercel |
| **G6** | magik-meetings, consensus1lev1 | אותה תבנית: חבילה + נתיב + scope | לפי האתר |

## 8. שאלות פתוחות

1. **ה-Postgres של מגדל השן** נמצא ב-Neon (2026-12-04), והאתר ב-Vercel ב-`ivory-tower.1lev1.com`. ה-VPS מתחבר ל-Neon דרך האינטרנט. מעבר של שניהם לשרת (DB ב-`mastra-postgres` והאתר ב-Docker) נשאר לשלב של `PLAN_VPS_ONLY`.
2. **הפגישות והקונצנזוס:** האם יש להם DB משלהם, או שהם כבר מדברים עם ה-API הזה
   (‏magik-meetings ו-consensus1lev1 מעבירים בקשות לכאן)? אם הנתונים שלהם כבר כאן,
   G6 הוא רק `surface` במניפסט, בלי חבילה.
3. **איך מבקשים אזור חדש:** מי שחיבר את השער רק ל-`lev` ורוצה להוסיף את מגדל השן.
   האם הוא מאשר מחדש את אותו מחבר (step-up עם 401 ו-`insufficient_scope`), או
   שאפשר להוסיף אזור למפתח מתוך ההגדרות ב-1lev1?
4. **האזור האחרון שנבחר:** לשמור אותו על המפתח או לכל session? שמירה על המפתח
   נוחה, אבל משנה את רשימת הכלים בין שיחות.
