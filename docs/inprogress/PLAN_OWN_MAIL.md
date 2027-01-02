# שרת מייל משלנו

**מצב, 2026-12-31:** השרת מותקן ורץ (שלב 2). כל רשומות ה-DNS וה-PTR פעילות, ומייל הניסיון
הראשון הגיע לתיבה הנכנסת ב-Gmail. האתר עדיין שולח דרך Zoho. יש גיבוי מוצפן מחוץ לשרת, והשחזור ממנו נוסה.
המתג `MAIL_OWN` וההתראה על מייל שחזר בנויים (שלבים 4 ו-5), כבויים, ומחכים לפריסה.
חסרים: ניסיון ב-Outlook, Yahoo ו-iCloud, והדלקת המתג.

**המטרה:** המיילים של האתר יוצאים מ-Stalwart על השרת שלנו, בלי ספק שיכול לחסום לנו את החשבון.
[המדיניות של Zoho Mail](https://www.zoho.com/mail/help/usage-policy.html) אוסרת מיילים אוטומטיים ותפעוליים, ולכן
גם אחרי שחרור החסימה זה פתרון זמני.

**לא כאן:** התור וקצב השליחה (`src/lib/server/mailQueue.ts`) נבנים בנפרד. התוכנית הזו מחליפה רק את השרת שהתור שולח אליו.

## איך זה בנוי

```
האתר → התור → Stalwart (רשת Docker פנימית) → Gmail, Outlook...
החזרות → mail.1lev1.com:25 → Stalwart
תשובות ל-notifications@ ותיבות של אנשים → Zoho, כמו היום
```

- השולח נשאר `notifications@1lev1.com`. כתובת ההחזרות (envelope) היא `bounce@mail.1lev1.com`, ולכן לא נוגעים ב-MX וב-SPF של `@`.
- Stalwart: שרת אחד בקונטיינר אחד. Postfix ו-Mailcow ותיקים יותר, אבל הם כמה רכיבים לתחזק.

## מה נבדק בשרת (91.90.82.93)

| בדיקה | תוצאה |
| - | - |
| זיכרון ודיסק | 9 GB זיכרון ו-40 GB דיסק פנויים |
| פורט 25 החוצה, IPv4 | פתוח: Gmail, Outlook, Yahoo, iCloud ו-Zoho ענו |
| פורט 25 החוצה, IPv6 | Gmail לא עונה. הקונטיינר ירוץ ברשת בלי IPv6 |
| רשימות שחורות | נקי ב-Spamhaus, SpamCop, Barracuda ו-UCEPROTECT 1-3 |
| פורט 25 פנימה | פתוח. Docker עוקף את ufw, ולכן הוא לא מופיע שם |
| תעודות | certbot עם webroot, כבר עובד לשבעה שמות |

לא ידוע: האם Contabo מגבילה את קצב השליחה (לא נמצא מסמך רשמי), והאם נגיע לתיבה או לספאם. שלב 3 בודק את זה.

## DNS

**GoDaddy, עכשיו:**

| סוג | Name | Value |
| - | - | - |
| A | `mail` | `91.90.82.93` |
| MX | `mail` | `mail.1lev1.com`, עדיפות 10 |
| TXT | `mail` | `v=spf1 ip4:91.90.82.93 -all` |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:baruch@1lev1.com` |

**GoDaddy, אחרי ההתקנה:** TXT בשם `s1._domainkey.mail` עם המפתח הציבורי. להציג אותו שוב, בשרת:
`openssl pkey -in ~/mail/dkim-s1.pem -pubout -outform DER | base64 -w0`, ולפניו `v=DKIM1; k=rsa; p=`.

**Contabo, אחרי שרשומת ה-A פעילה:** Reverse DNS (PTR) של `91.90.82.93` ל-`mail.1lev1.com`, במקום
`vmi3736442.contaboserver.net`.

**לא נוגעים:** ה-MX וה-SPF של `@` ו-`zmail._domainkey`. התיבות ב-Zoho תלויות בהן.

## שלבים

**1. DNS.** ארבע הרשומות וה-PTR.

**2. התקנה.**
- `stalwartlabs/stalwart` בגרסה נעוצה, לא `latest`: כמה גרסאות 1.2 ו-1.3 נמשכו חזרה. הגבלת זיכרון 2 GB.
- לעולם פתוח רק פורט 25. שליחה מהאתר ברשת הפנימית עם סיסמה, ומסך הניהול דרך SSH בלבד.
- תעודה ל-`mail.1lev1.com` מ-certbot. Stalwart לא טוען תעודת קובץ מחודשת לבד, ולכן hook של החידוש שולח לו `HUP`.
- DKIM מסוג RSA 2048 על `mail.1lev1.com`, ולא על `1lev1.com`: ב-DMARC תת-דומיין נחשב תואם, וכך Stalwart לא מכיר את
  `1lev1.com`. דומיין שהוא מכיר נחשב אצלו מקומי, ומייל ל-`baruch@` היה נתקע אצלו במקום לצאת ל-Zoho. שם השרת (EHLO) הוא `mail.1lev1.com`, זהה ל-PTR.
- גיבוי לילי מובנה בשרת, 14 יום. מחוץ לשרת: היעד `stalwart-mail` ב-`../db-backups` מושך כל לילה את `pack.sh` (המאגר,
  ההגדרות, הסיסמאות ומפתח ה-DKIM), מצפין ומעלה ל-B2.
- שחזור: `Restore-EncryptedBackup.ps1 -Path stalwart-mail/<קובץ>`, לפרוס ל-`~/mail`, `chown 2000:2000` ל-`etc`, `data`
  ו-`backups`, להריץ את הקונטיינר פעם אחת עם `--restore-backup /var/backups/stalwart`, ואז `docker compose up -d`.
  התעודה לא בגיבוי: certbot מנפיק חדשה.
- בדיקת קבלה: מבחוץ אי אפשר לשלוח דרכו לכתובת זרה (open relay), ו-SPF, DKIM ו-DMARC עוברים.

**איפה זה:** `/home/ubuntu/mail` בשרת, והמקור ב-`scripts/deploy/mail/`. ניהול: `./cli.sh query Account` בשרת, או
`ssh -L 8090:127.0.0.1:8090` ואז `http://localhost:8090/admin`. הסיסמאות רק בשרת: `.cli.env` (מנהל) ו-`.site.env` (האתר,
`bounce@mail.1lev1.com`, פורט 465). נבדק מבחוץ: שליחה בלי התחברות נדחית, ופתוח רק פורט 25.

**3. מיילי ניסיון.** לתיבות שלנו ב-Gmail, Outlook, Yahoo ו-iCloud. ממשיכים רק אם הם מגיעים לתיבה. ב-Outlook, אם הכתובת
חסומה, מבקשים הסרה ב-sender.office.com. נרשמים ל-Google Postmaster Tools ול-Microsoft SNDS.

**4. חיבור האתר.** בנוי. Stalwart מחובר גם לרשת `app_app-network`, והמתג `MAIL_OWN` ב-`/home/ubuntu/api/.env`
(ליד `MAIL_OWN_PASS` ו-`MAIL_HOOK_KEY`):
- `off`: הכול ב-Zoho, כמו היום. זו גם הדרך חזרה.
- `notices`: התראות אצלנו, סיסמה ואישור הרשמה עוד ב-Zoho. שבועיים, בקצב שעולה לאט.
- `all`: הכול אצלנו.

אם Stalwart לא עונה, המייל יוצא דרך Zoho והצוות מקבל הודעה. מייל שאולי כבר נמסר לו לא נשלח שוב.

**5. לדעת כשמייל נכשל.** היום Zoho מסרבת מיד ו-`mailAlarm` מודיע. Stalwart יקבל כל מייל מהאתר, והסירוב של Gmail יגיע
אחר כך כהחזרה. בנוי: webhook חתום של Stalwart (`delivery.dsn-perm-fail`) קורא ל-`/api/mail/bounce`, ומשם ל-`mailAlarm`,
שמבדיל בין כתובת שגויה לסירוב בגללנו. לבדוק אחרי הפריסה עם החזרה אמיתית אחת. עוד לא בנוי: כתובת שלא קיימת לא מקבלת שוב.

**6. סיום.** `List-Unsubscribe` בהתראות, DMARC ל-`p=quarantine` כשהדוחות נקיים (הוא חל גם על התיבות ב-Zoho), ועדכון
`privacy.json` בתשע השפות ו-`PLAN_SECURITY_BASELINE.md`.

## תיבות של אנשים, אחר כך

אחרי כ-3 חודשים יציבים מחליטים אם להעביר גם את `baruch@` והשאר. בעד: הנתונים אצלנו, בלי תשלום לתיבה, כתובת לכל רקמה.
נגד: כשהשרת נופל גם המייל של הצוות נופל, וב-Stalwart אין עדיין webmail (צריך Outlook, Thunderbird או הטלפון).
ההעברה: ייבוא התיבות, ואז MX ו-SPF של `@` לשרת שלנו.
