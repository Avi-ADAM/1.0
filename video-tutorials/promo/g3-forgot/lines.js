// G3 "שכח לכבות" (part D of VIDEOS_TO_PREPARE.md) — every spoken line, both languages. _reel/voice.py reads the LINES block (strict JSON).
window.LINES = {
 "voices": {
  "narrator": {"he": {"engine": "eleven"}, "en": {"engine": "gemini", "voice": "Charon", "style": "Warm, confident narrator of a short social video. Natural pace, friendly, not salesy."}},
  "itai": {"he": {"engine": "gemini", "voice": "Puck", "tempo": 1.1, "style": "A cheerful guy at a wedding, a little drunk on joy, shouting into his phone over loud music. Comic timing."}, "en": {"engine": "eleven", "voice": "IKne3meq5aSn9XLyUdCD", "tempo": 1.05}},
  "barak": {"engine": "gemini", "voice": "Orus", "tempo": 1.1, "style": "A colleague stuck waiting in a video call, deadpan, disappointed. Dry humor."}
 },
 "lines": {
  "b1": {"who": "barak", "he": "...הוא אמר שהוא פנוי.", "en": "...He said he was free."},
  "i1": {"who": "itai", "he": "אני תמיד פנוי בשבילכם! רגע, מה?", "en": "I'm always free for you guys! Wait, what?", "en_say": "[laughs] I'm always free for you guys! [confused] Wait, what?"},
  "vo": {"who": "narrator", "he": "בפגישות זהב הזמינות נכבית מעצמה — אחרי שעה, או כמה שתבחרו. עדיין פנויים? מאריכים בלחיצה.", "he_say": "בִּפְגִישׁוֹת זָהָב, הזמינוּת נִכְבֵּית מעצמה. אחרי שעה, או כמה שתבחרו. עדיין פנויים? מאריכים בלחיצה.", "en": "In Golden Meetings your availability switches itself off — after an hour, or however long you choose. Still free? One tap extends it."},
  "i2": {"who": "itai", "he": "סוף סוף, חתונה בלי ישיבת צוות.", "en": "Finally, a wedding without a team meeting.", "style": "The same guy at the wedding, relaxed and content, a happy sigh."},
  "end": {"who": "narrator", "he": "זמין עכשיו. לא לנצח.", "he_say": "זָמִין עכשיו. לא לנצח.", "en": "Available now. Not forever."}
 }
};
window.STR = {
  "hook": {"he": "סימנתי שאני פנוי.<br>בתשע בבוקר.", "en": "I marked myself as free.<br>At nine in the morning."},
  "avail": {"he": "זמין עכשיו", "en": "Available now"},
  "at": {"he": "16:30", "en": "4:30 PM"},
  "wait": {"he": "ישיבת צוות · מחכים לאיתי", "en": "Team meeting · waiting for Itai"},
  "n1": {"he": "איתי", "en": "Itai"},
  "n2": {"he": "ליאת", "en": "Liat"},
  "n3": {"he": "ברק", "en": "Barak"},
  "n4": {"he": "טל", "en": "Tal"},
  "rwed": {"he": "בחתונה של אחותו", "en": "At his sister's wedding"},
  "fix": {"he": "זה קרה לנו.<br>אז תיקנו.", "en": "This happened to us.<br>So we fixed it."},
  "t0": {"he": "09:00", "en": "9:00 AM"},
  "t1": {"he": "09:01", "en": "9:01 AM"},
  "t2": {"he": "09:30", "en": "9:30 AM"},
  "t3": {"he": "09:58", "en": "9:58 AM"},
  "t4": {"he": "10:00", "en": "10:00 AM"},
  "t5": {"he": "11:25", "en": "11:25 AM"},
  "l1": {"he": "זמין עכשיו.", "en": "Available now."},
  "l2": {"he": "לא לנצח.", "en": "Not forever."},
  "brand": {"he": "פגישות זהב", "en": "Golden Meetings"},
  "note": {"he": "פגישות זהב · בחינם", "en": "Golden Meetings · free"},
  "cta": {"he": "meetings.1lev1.com", "en": "meetings.1lev1.com"}
};
