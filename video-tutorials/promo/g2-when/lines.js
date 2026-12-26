// G2 "מתי נוח לכם?" (part D of VIDEOS_TO_PREPARE.md) — every spoken line, both languages. _reel/voice.py reads the LINES block (strict JSON).
window.LINES = {
 "voices": {
  "narrator": {"he": {"engine": "eleven"}, "en": {"engine": "gemini", "voice": "Charon", "style": "Warm, confident narrator of a short social video. Natural pace, friendly, not salesy."}},
  "guy": {"engine": "gemini", "voice": "Fenrir", "tempo": 1.28, "style": "A guy jogging in place in a mockumentary interview: slightly out of breath, picky, dead serious. Comic timing."},
  "michal": {"he": {"engine": "eleven", "voice": "hpp4J3VqNfWAUOO0d1Us", "tempo": 1.15}, "en": {"engine": "gemini", "voice": "Kore", "tempo": 1.24, "style": "An exhausted new mother whispering in a mockumentary interview so as not to wake the baby on her shoulder. Dry, precise. Comic."}},
  "alon": {"he": {"engine": "eleven", "voice": "nPczCjzI2devNBz1zQrb", "tempo": 1.15}, "en": {"engine": "gemini", "voice": "Algenib", "tempo": 1.3, "style": "A night owl with headphones in a mockumentary interview, low cool voice, proud of living at night. Comic."}},
  "ruth": {"engine": "gemini", "voice": "Leda", "tempo": 1.24, "style": "A smiling woman in a mockumentary interview: radiant and generous in the first sentence, then a very fast embarrassed small print. Comic timing."}
 },
 "lines": {
  "p1": {"who": "guy", "he": "בבוקר. אבל לא מוקדם. וגם לא מאוחר.", "en": "Mornings. But not early. And also not late."},
  "p2": {"who": "michal", "he": "בין שמונה וחצי לתשע. אם הוא נרדם.", "he_say": "[whispers] בין שמונה וחצי לתשע. אם הוא נִרְדָּם.", "en": "Between eight thirty and nine. If he falls asleep."},
  "p3": {"who": "alon", "he": "אחרי אחת עשרה בלילה. אני חי בלילה.", "he_say": "אחרי אַחַת עֶשְׂרֵה בלילה. אני חַי בלילה.", "en": "After eleven at night. I live at night."},
  "p4": {"who": "ruth", "he": "אני גמישה לגמרי! חוץ משני, רביעי וחמישי.", "he_say": "אני גְּמִישָׁה לגמרי! ... חוץ מִשֵּׁנִי, רביעי וחמישי.", "en": "I'm totally flexible! Except Monday, Wednesday and Thursday.", "en_say": "I'm totally flexible! ... Except Monday, Wednesday and Thursday."},
  "vo": {"who": "narrator", "tempo": 1.1, "he": "בפגישת זהב לא שואלים מתי. כל אחד לוחץ 'זמין' כשהוא פנוי — וכשזה קורה לכולם באותו רגע, הפגישה מוכנה.", "he_say": "בִּפְגִישַׁת זָהָב לא שואלים מתי. כל אחד לוחץ זָמִין כשהוא פנוי. וכשזה קורה לכולם באותו רגע, הפגישה מוכנה.", "en": "A golden meeting doesn't ask when. Everyone taps 'available' when they're free — and when that happens to all of you at once, the meeting is ready."},
  "p3b": {"who": "alon", "he": "רגע, אז מתי הפגישה?", "he_say": "[confused] רגע, אז מתי הפגישה?", "en": "Wait, so when's the meeting?", "style": "The same night owl, dozing in front of his phone and waking up with a start: confused, sleepy. Comic."},
  "end": {"who": "narrator", "tempo": 1.08, "he": "פגישות זהב. הזמן שמתאים לכולם מוצא אתכם.", "he_say": "פְּגִישׁוֹת זָהָב. הזמן שמתאים לכולם, מוצא אתכם.", "en": "Golden Meetings. The time that suits everyone finds you."}
 }
};
window.STR = {
  "hook": {"he": "שאלנו ארבעה שותפים<br>מתי נוח להם להיפגש", "en": "We asked four partners<br>when it suits them to meet"},
  "n1": {"he": "גיא", "en": "Guy"},
  "n2": {"he": "מיכל", "en": "Michal"},
  "n3": {"he": "אלון", "en": "Alon"},
  "n4": {"he": "רותם", "en": "Ruth"},
  "r1": {"he": "שותף", "en": "Partner"},
  "r2": {"he": "שותפה", "en": "Partner"},
  "r3": {"he": "שותף", "en": "Partner"},
  "r4": {"he": "שותפה · גמישה", "en": "Partner · flexible"},
  "poll": {"he": "סקר: מתי נוח לכם?", "en": "Poll: when suits you?"},
  "cols": {"he": "א׳,ב׳,ג׳,ד׳,ה׳", "en": "Mon,Tue,Wed,Thu,Fri"},
  "zero": {"he": "משבצות משותפות: 0", "en": "Slots in common: 0"},
  "now": {"he": "עכשיו.", "en": "Now."},
  "mt": {"he": "ישיבת שותפים", "en": "Partners’ meeting"},
  "l1": {"he": "פגישות זהב.", "en": "Golden Meetings."},
  "l2": {"he": "הזמן שמתאים לכולם<br>מוצא אתכם.", "en": "The time that suits<br>everyone finds you."},
  "brand": {"he": "פגישות זהב", "en": "Golden Meetings"},
  "note": {"he": "בחינם · בלי תאריך · בלי סקר זמנים", "en": "Free · no date · no scheduling poll"},
  "cta": {"he": "meetings.1lev1.com", "en": "meetings.1lev1.com"}
};
