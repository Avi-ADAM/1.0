// G6 "צריך לדבר עם המועמד" (part D of VIDEOS_TO_PREPARE.md) — every spoken line, both languages. _reel/voice.py reads the LINES block (strict JSON).
window.LINES = {
 "voices": {
  "narrator": {"he": {"engine": "eleven"}, "en": {"engine": "gemini", "voice": "Charon", "style": "Warm, confident narrator of a short social video. Natural pace, friendly, not salesy."}},
  "shira": {"engine": "gemini", "voice": "Kore", "tempo": 1.1, "style": "A tired woman, defeated by scheduling, but speaking clearly. Dry humor. Clear diction."},
  "ori": {"engine": "eleven", "voice": "iP95p4xoKVk53GoZ742B", "tempo": 1.05}
 },
 "lines": {
  "s1": {"who": "shira", "he": "רק רציתי עשר דקות איתו.", "he_say": "רק רציתי עֶשֶׂר דקות איתו.", "en": "I only wanted ten minutes with him."},
  "vo": {"who": "narrator", "tempo": 1.1, "he": "מכל רקמה, תפקיד או משימה, וגם ממי שמציע משאב — כפתור אחד, והפגישה כבר יודעת עם מי. משם היא נקבעת כשכולם פנויים.", "he_say": "מִכָּל רִקְמָה, תפקיד או משימה, וגם ממי שמציע מַשְׁאָב. כפתור אחד, והפגישה כבר יודעת עם מי. משם היא נקבעת, כשכולם פנויים.", "en": "From any rikma, role or mission, or from someone offering a resource — one button, and the meeting already knows with whom. From there, it's set when everyone is free.", "en_say": "From any rikma, role or mission, or from someone offering a resource. One button, and the meeting already knows with whom. From there, it's set when everyone is free."},
  "o1": {"who": "ori", "he": "עכשיו? יאללה, אני בתור ממילא.", "he_say": "עכשיו? [laughs] יאללה, אני בתור ממילא.", "en": "Now? Sure, I'm stuck in line anyway.", "en_say": "Now? [laughs] Sure, I'm stuck in line anyway."},
  "end": {"who": "narrator", "he": "פגישות זהב, בתוך הרקמה שלכם.", "he_say": "פְּגִישׁוֹת זָהָב, בתוך הָרִקְמָה שלכם.", "en": "Golden Meetings, inside your rikma."}
 }
};
window.STR = {
  "hook": {"he": "מישהו מציע לרקמה אולפן.<br>צריך לדבר איתו.", "en": "Someone's offering a studio.<br>We need to talk to him."},
  "n1": {"he": "שירה", "en": "Shira"},
  "n2": {"he": "אורי", "en": "Ori"},
  "n3": {"he": "תום", "en": "Tom"},
  "r1": {"he": "שותפה ברקמה", "en": "Partner in the rikma"},
  "r2": {"he": "מציע אולפן", "en": "Offering a studio"},
  "copy": {"he": "הועתק: אורי", "en": "Copied: Ori"},
  "cal": {"he": "יומן", "en": "Calendar"},
  "tab1": {"he": "היומן שלי", "en": "My calendar"},
  "tab2": {"he": "היומן של תום", "en": "Tom's calendar"},
  "tab3": {"he": "היומן של... אורי?", "en": "Ori's calendar?"},
  "q1": {"he": "היי אורי! מתי נוח לך?", "en": "Hi Ori! When suits you?"},
  "q2": {"he": "צירפתי את תום 🙂", "en": "Adding Tom 🙂"},
  "q3": {"he": "מי זה בכלל?", "en": "Who even is this?"},
  "or": {"he": "או", "en": "Or"},
  "rk": {"he": "הסטודיו", "en": "The Studio"},
  "res": {"he": "אולפן הקלטות", "en": "Recording studio"},
  "bt": {"he": "📅 זמינות לפגישות<br>✅ = סימנת זמינות · 💤 = בלי זמינות<br>לחיצה על פגישה מסמנת או מבטלת את הזמינות שלך בה.", "en": "📅 Meeting availability<br>✅ = you are available · 💤 = not available<br>Tap a meeting to mark or cancel your availability for it."},
  "bmt": {"he": "אולפן הקלטות · אורי", "en": "Recording studio · Ori"},
  "bon": {"he": "✅ סימנת זמינות לפגישה \"אולפן הקלטות · אורי\". שאר המשתתפים קיבלו עדכון.", "en": "✅ You are now available for \"Recording studio · Ori\". The other participants were notified."},
  "brd": {"he": "✨ כל המשתתפים בפגישה \"אולפן הקלטות · אורי\" זמינים — אפשר להתחיל!", "en": "✨ Everyone in \"Recording studio · Ori\" is available — you can start!"},
  "bot": {"he": "הבוט של 1lev1", "en": "The 1lev1 bot"},
  "l1": {"he": "פגישות זהב,", "en": "Golden Meetings,"},
  "l2": {"he": "בתוך הרקמה שלכם.", "en": "inside your rikma."},
  "brand": {"he": "פגישות זהב", "en": "Golden Meetings"},
  "cta": {"he": "1lev1.com", "en": "1lev1.com"}
};
