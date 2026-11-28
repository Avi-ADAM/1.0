// R1 "240 אחוז" — every spoken line, both languages. _reel/voice.py reads the LINES block (strict JSON).
window.LINES = {
 "voices": {
  "narrator": { "he": { "engine": "eleven" }, "en": { "engine": "gemini", "voice": "Charon",
    "style": "Warm, confident narrator of a short social video. Natural pace, friendly, not salesy." } },
  "p1": { "engine": "gemini", "voice": "Fenrir", "tempo": 1.12, "style": "A cocky guy in a mockumentary interview, coffee in hand, totally sure of himself. Comic timing." },
  "p2": { "engine": "gemini", "voice": "Kore", "tempo": 1.12, "style": "A woman rolling her eyes in a mockumentary interview: dismissive pause, then a confident number. Dry humor." },
  "p3": { "engine": "gemini", "voice": "Algenib", "tempo": 1.12, "style": "A lazy guy lying on a couch in a mockumentary interview, slow and smug, entitled." },
  "p4": { "engine": "gemini", "voice": "Leda", "tempo": 1.12, "style": "A woman behind a pile of binders in a mockumentary interview, quick, proud of being humble. Comic." }
 },
 "lines": {
  "p1": { "who": "p1", "he": "תכל׳ס? 70 אחוז. בלי להעליב.", "he_say": "תַּכְלֶס? שבעים אחוז. בלי להעליב.", "en": "Honestly? 70 percent. No offense.", "en_say": "Honestly? Seventy percent. No offense." },
  "p2": { "who": "p2", "tempo": 1.22, "he": "אני לא סופרת... אבל 80.", "he_say": "אני לא סופרת... אבל שמונים.", "en": "I don't keep count... but 80.", "en_say": "I don't keep count... but eighty." },
  "p3": { "who": "p3", "tempo": 1.28, "he": "הרעיון היה שלי. אז 50. מינימום.", "he_say": "הרעיון היה שלי. אז חמישים. מינימום.", "en": "The idea was mine. So 50. Minimum.", "en_say": "The idea was mine. So fifty. Minimum." },
  "p4": { "who": "p4", "he": "40. ואני היחידה שצנועה פה.", "he_say": "ארבעים. ואני היחידה שצנועה פה.", "en": "40. And I'm the only modest one here.", "en_say": "Forty. And I'm the only modest one here." },
  "vo": { "who": "narrator", "he": "ברקמה אף אחד לא צריך לזכור. השעות נרשמות, השותפים מאשרים, והחלק מחושב לבד.",
    "he_say": "בָּרִקְמָה אף אחד לא צריך לזכור. השעות נרשמות, השותפים מאשרים, והחלק מחושב לבד.",
    "en": "In a rikma, nobody has to remember. Hours are logged, the partners approve them, and the share works itself out." },
  "p3b": { "who": "p3", "he": "רגע, רעיון זה לא שעות?", "en": "Wait, an idea isn't hours?",
    "style": "The same lazy couch guy, now peeking at his phone, genuinely offended and confused. Comic." },
  "end": { "who": "narrator", "he": "שותפות שמסתכמת למאה. אחד-לב-אחד.", "en": "A partnership that adds up to a hundred. One love one." }
 }
};
window.STR = {
  hook: { he: "שאלנו ארבעה שותפים<br>איזה חלק מהעבודה<br>כל אחד עשה", en: "We asked four partners<br>how much of the work<br>each of them did" },
  n1: { he: "יוני", en: "Jon" }, n2: { he: "מאיה", en: "Maya" }, n3: { he: "אלון", en: "Alon" }, n4: { he: "רותם", en: "Ruth" },
  r1: { he: "שותף", en: "Partner" }, r2: { he: "שותפה", en: "Partner" }, r3: { he: "שותף · בעל הרעיון", en: "Partner · the idea guy" }, r4: { he: "שותפה", en: "Partner" },
  rk: { he: "רקמה: הסטודיו", en: "Rikma: The Studio" },
  rksub: { he: "4 שותפים · שעות שאושרו", en: "4 partners · approved hours" },
  hrs: { he: "שע׳", en: "h" },
  ok: { he: "✓ אושרו", en: "✓ approved" },
  total: { he: "סה״כ", en: "Total" },
  l1: { he: "שותפות", en: "A partnership" },
  l2: { he: "שמסתכמת ל־100.", en: "that adds up to 100." },
  cta: { he: "1lev1.com/partnership", en: "1lev1.com/partnership" }
};
