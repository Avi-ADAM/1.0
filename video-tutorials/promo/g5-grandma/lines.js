// G5 "סבתא לא נרשמת" (part D of VIDEOS_TO_PREPARE.md) — every spoken line, both languages. _reel/voice.py reads the LINES block (strict JSON).
window.LINES = {
 "voices": {
  "narrator": {"he": {"engine": "eleven"}, "en": {"engine": "gemini", "voice": "Charon", "style": "Warm, confident narrator of a short social video. Natural pace, friendly, not salesy."}},
  "gran": {"engine": "gemini", "voice": "Gacrux", "tempo": 1.08, "style": "A sharp, funny grandmother in her eighties, elderly voice, suspicious of the tablet, completely sure she is right. Warm. Comic timing. Clear diction."}
 },
 "lines": {
  "g1": {"who": "gran", "he": "חשבון? יש לי חשבון בבנק.", "en": "An account? I have an account. At the bank."},
  "g2": {"who": "gran", "he": "תו מיוחד... הנכד שלי מיוחד.", "he_say": "תָּו מיוחד... הנכד שלי מיוחד.", "en": "A special character... My grandson is a special character."},
  "g3": {"who": "gran", "he": "איזה מייל? המייל זה הבן שלי.", "he_say": "איזה מייל? המייל זה הַבֵּן שלי.", "en": "What email? The email is my son."},
  "vo": {"who": "narrator", "he": "בפגישת זהב מזמינים אורח בקישור אישי. בלי הרשמה, בלי סיסמה — רק שם.", "he_say": "בִּפְגִישַׁת זָהָב מזמינים אורח בקישור אישי. בלי הרשמה, בלי סיסמה. רק שם.", "en": "In a golden meeting you invite a guest with a personal link. No sign-up, no password — just a name."},
  "g4": {"who": "gran", "he": "מי אוכל אצלי בשישי?", "he_say": "מי אוכל אֶצְלִי בְּשִׁישִׁי?", "en": "Who's eating at my place on Friday?", "style": "The same grandmother, triumphant and loving, getting straight to what matters. Warm."},
  "end": {"who": "narrator", "he": "פגישות זהב. כולם מוזמנים, גם מי שלא נרשם.", "he_say": "פְּגִישׁוֹת זָהָב. כולם מוזמנים, גם מי שלא נרשם.", "en": "Golden Meetings. Everyone's invited, even those who never sign up."}
 }
};
window.STR = {
  "hook": {"he": "הזמנתי את סבתא<br>לפגישה משפחתית", "en": "I invited Grandma<br>to a family meeting"},
  "nm": {"he": "סבתא רחל", "en": "Grandma Rachel"},
  "a1": {"he": "יצירת חשבון", "en": "Create an account"},
  "a1b": {"he": "כבר יש לך חשבון?", "en": "Already have an account?"},
  "a2": {"he": "בחירת סיסמה", "en": "Choose a password"},
  "a2b": {"he": "8 תווים · אות גדולה · תו מיוחד", "en": "8 characters · a capital · a special character"},
  "a3": {"he": "שלחנו קוד אימות למייל", "en": "We emailed you a code"},
  "a3b": {"he": "הקוד בתוקף ל־5 דקות", "en": "The code is valid for 5 minutes"},
  "next": {"he": "המשך", "en": "Continue"},
  "wam": {"he": "היי! הוזמנת לפגישת זהב \"פגישה משפחתית\" ✨<br>נכנסים בלי הרשמה, דרך הקישור האישי שלך:<br><u>meetings.1lev1.com/…</u>", "en": "Hi! You're invited to the Golden Meeting \"Family meeting\" ✨<br>No sign-up needed, just your personal link:<br><u>meetings.1lev1.com/…</u>"},
  "wa": {"he": "וואטסאפ", "en": "WhatsApp"},
  "from": {"he": "עידו 💙", "en": "Ido 💙"},
  "l1": {"he": "כולם מוזמנים,", "en": "Everyone's invited,"},
  "l2": {"he": "גם מי שלא נרשם.", "en": "even those who<br>never sign up."},
  "brand": {"he": "פגישות זהב", "en": "Golden Meetings"},
  "note": {"he": "בחינם · בלי תאריך · בלי סקר זמנים", "en": "Free · no date · no scheduling poll"},
  "cta": {"he": "meetings.1lev1.com", "en": "meetings.1lev1.com"}
};
