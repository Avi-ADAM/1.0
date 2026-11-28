// C6 "לאבא שלי יש הכול" — every spoken line, both languages. _reel/voice.py reads the LINES block (strict JSON).
// A wish can be an experience ("a gift for someone you love" is one of the concierge's opening seeds).
// The parts on the card are illustrated - check them against a real concierge breakdown before publishing.
window.LINES = {
 "voices": {
  "narrator": { "he": { "engine": "eleven" }, "en": { "engine": "gemini", "voice": "Charon",
    "style": "Warm, confident narrator of a short social video. Natural pace, friendly, not salesy." } },
  "dad": { "engine": "eleven", "voice": "cjVigY5qzO86Huf0OWal" },
  "sis": { "engine": "eleven", "voice": "pFZP5JQG7iQjIQuC4Bku" }
 },
 "lines": {
  "thanks": { "who": "dad", "he": "...תודה.", "he_say": "[politely, forcing a smile] תודה.", "en": "...thank you.", "en_say": "[politely, forcing a smile] Thank you." },
  "sis": { "who": "sis", "he": "אבא סיפר פעם שהוא ניגן בלהקה בצבא.", "he_say": "[thoughtful] אבא סיפר פעם שהוא ניגן בלהקה בצבא.",
    "en": "Dad once said he played in a band in the army.", "en_say": "[thoughtful] Dad once said he played in a band in the army." },
  "vo": { "who": "narrator", "he": "מתנה שלא נמכרת בחנות? מבקשים אותה.", "en": "A gift no shop sells? Ask for it." },
  "ties": { "who": "dad", "he": "את העניבות אני מחזיר.", "he_say": "[into the microphone, delighted] את העניבות אני מחזיר.",
    "en": "I'm returning the ties.", "en_say": "[into the microphone, delighted] I'm returning the ties." },
  "end": { "who": "narrator", "he": "יש דברים שלא קונים. מבקשים. אחד-לב-אחד.", "en": "Some things you don't buy. You ask. One love one." }
 }
};
window.STR = {
  hook: { he: "מה קונים לאבא<br>שיש לו הכול?", en: "What do you get a dad<br>who has everything?" },
  g1: { he: "עניבה", en: "A tie" }, g2: { he: "גרביים", en: "Socks" }, g3: { he: "עוד עניבה", en: "Another tie" }, g4: { he: "ארגונית לעניבות", en: "A tie organizer" },
  dad: { he: "אבא", en: "Dad" }, sis: { he: "נוֹגָה, הקטנה", en: "Noga, the youngest" },
  label: { he: "בקשה חדשה", en: "New request" },
  text: { he: "ערב אחד שבו אבא שלי מנגן שוב עם חברים — צריך מקום קטן, מערכת הגברה ומישהו שיצלם.",
    en: "One evening where my dad plays again with his friends — we need a small venue, a sound system and someone to film it." },
  tag1: { he: "מקום קטן לערב", en: "A small venue" },
  tag2: { he: "מערכת הגברה", en: "Sound system" },
  tag3: { he: "צילום", en: "Filming" },
  l1: { he: "יש דברים שלא קונים.", en: "Some things you don't buy." },
  l2: { he: "מבקשים.", en: "You ask." },
  cta: { he: "1lev1.com/made-for-you", en: "1lev1.com/made-for-you" },
  note: { he: "אפשר להתחיל לכתוב בלי להירשם · הבקשה עצמה בחינם", en: "Start writing without signing up · the request itself is free" }
};
