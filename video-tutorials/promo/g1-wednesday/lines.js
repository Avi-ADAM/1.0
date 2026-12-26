// G1 "מה עם רביעי?" (part D of VIDEOS_TO_PREPARE.md) — every spoken line, both languages. _reel/voice.py reads the LINES block (strict JSON).
window.LINES = {
 "voices": {
  "narrator": {"he": {"engine": "eleven"}, "en": {"engine": "gemini", "voice": "Charon", "style": "Warm, confident narrator of a short social video. Natural pace, friendly, not salesy."}},
  "dan": {"he": {"engine": "gemini", "voice": "Fenrir", "tempo": 1.1, "style": "A cheerful guy proposing a time for a meeting in a group chat, optimistic, quick. Comic timing."}, "en": {"engine": "eleven", "voice": "TX3LPaxmHKxFdv7VOQHJ", "tempo": 1.05}},
  "noa": {"engine": "eleven", "voice": "FGY2WhTYpPnrIDTdsKH5", "tempo": 1.05},
  "omer": {"engine": "eleven", "voice": "bIHbv24MWmeRgasZH58o", "tempo": 1.05}
 },
 "lines": {
  "d1": {"who": "dan", "he": "רביעי בעשר?", "en": "Wednesday at ten?", "en_say": "[cheerful] Wednesday at ten?"},
  "n1": {"who": "noa", "he": "רביעי אני בגן. חמישי?", "he_say": "רביעי אני בַּגַּן. חמישי?", "en": "Wednesday I'm at the preschool. Thursday?"},
  "o1": {"who": "omer", "he": "חמישי אני בחו״ל. ראשון?", "he_say": "חמישי אני בְּחוּל. ראשון?", "en": "Thursday I'm abroad. Monday?", "en_say": "Thursday I'm abroad. Monday?"},
  "d2": {"who": "dan", "he": "ראשון זה... רביעי הבא?", "en": "Monday's... how about next Wednesday?", "en_say": "Monday's... [hopeful] how about next Wednesday?", "style": "The same cheerful guy, losing hope mid-sentence, then trying again anyway. Comic. Clear Hebrew diction."},
  "vo": {"who": "narrator", "he": "בפגישת זהב אין תאריך. כל אחד מסמן שהוא פנוי כשהוא פנוי — וברגע שכולם פנויים יחד, כולם יודעים.", "he_say": "בִּפְגִישַׁת זָהָב אין תאריך. כל אחד מסמן שהוא פנוי, כשהוא פנוי. וברגע שכולם פנויים יחד, כולם יודעים.", "en": "A golden meeting has no date. Everyone marks themselves free when they are free — and the moment you're all free together, everyone knows."},
  "n2": {"who": "noa", "he": "רגע, אנחנו נפגשים? עכשיו? ...טוב, יאללה.", "he_say": "[shocked] רגע, אנחנו נִפְגָּשִׁים? עכשיו? [thoughtful] ...טוב, יאללה.", "en": "Wait, we're meeting? Now? ...Okay, let's go.", "en_say": "[shocked] Wait, we're meeting? Now? [thoughtful] ...Okay, let's go.", "style": "A woman in pajamas, startled by her phone at night: surprised, a beat of thought, then happily giving in. Comic."},
  "end": {"who": "narrator", "he": "פגישות זהב. בלי 'מה עם רביעי'.", "he_say": "פְּגִישׁוֹת זָהָב. בלי: מה עם רביעי.", "en": "Golden Meetings. No more 'what about Wednesday'."}
 }
};
window.STR = {
  "hook": {"he": "ניסינו לקבוע<br>פגישה של חצי שעה", "en": "We tried to set up<br>a half-hour meeting"},
  "group": {"he": "שלושתנו 🚀", "en": "The three of us 🚀"},
  "msgs": {"he": "הודעות", "en": "messages"},
  "n1": {"he": "דני", "en": "Dan"},
  "n2": {"he": "נועה", "en": "Noa"},
  "n3": {"he": "עומר", "en": "Omer"},
  "month": {"he": "מתי נפגשים?", "en": "When do we meet?"},
  "after": {"he": "אחרי החגים", "en": "After the holidays"},
  "days": {"he": "א׳,ב׳,ג׳,ד׳,ה׳,ו׳,ש׳", "en": "Mon,Tue,Wed,Thu,Fri,Sat,Sun"},
  "mt": {"he": "הפודקאסט שלנו", "en": "Our podcast"},
  "push": {"he": "✨ כולם זמינים! הפגישה מוכנה", "en": "✨ Everyone is ready!"},
  "pushb": {"he": "כל המשתתפים בפגישה \"הפודקאסט שלנו\" זמינים כעת. אפשר להתחיל!", "en": "Everyone in \"Our podcast\" is now available. Let's meet!"},
  "bubbles": {"he": "רביעי בעשר?|לא יכולה|חמישי?|בטיסה ✈️|אולי ראשון|ראשון קשה לי|שמונה בבוקר??|😅|מה עם שישי|שישי זה שישי|אז רביעי?|איזה רביעי|הבא|👍|רגע לא", "en": "Wed at ten?|can't|Thursday?|flying ✈️|maybe Monday|Monday's hard|8 am??|😅|what about Friday|Friday is Friday|so Wednesday?|which one|next one|👍|wait no"},
  "l1": {"he": "פגישות זהב.", "en": "Golden Meetings."},
  "l2": {"he": "בלי ״מה עם רביעי״.", "en": "No more “what about Wednesday”."},
  "brand": {"he": "פגישות זהב", "en": "Golden Meetings"},
  "note": {"he": "בחינם · בלי תאריך · בלי סקר זמנים", "en": "Free · no date · no scheduling poll"},
  "cta": {"he": "meetings.1lev1.com", "en": "meetings.1lev1.com"}
};
