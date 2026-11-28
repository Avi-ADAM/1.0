// C2 "רק פרפרים" — every spoken line, both languages. _reel/voice.py reads the LINES block (strict JSON).
// The request text and its parts are the real /made-for-you card (src/lib/translations/<lang>/madeForYou.json, "card").
window.LINES = {
 "voices": {
  "narrator": { "he": { "engine": "eleven" }, "en": { "engine": "gemini", "voice": "Charon",
    "style": "Warm, confident narrator of a short social video. Natural pace, friendly, not salesy." } },
  "b1": { "engine": "gemini", "voice": "Orus", "tempo": 1.12, "style": "A friendly, slightly flustered baker on the phone, apologetic but firm. Light comedy." },
  "b2": { "engine": "gemini", "voice": "Gacrux", "tempo": 1.12, "style": "A warm older baker on the phone, kindly explaining something obvious to her. Light comedy." },
  "b3": { "engine": "gemini", "voice": "Umbriel", "tempo": 1.12, "style": "A baker on the phone, amused and incredulous, as if the answer were obvious. Light comedy." },
  "kid": { "he": { "engine": "gemini", "voice": "Zephyr", "tempo": 1.12, "style": "A very serious, strict restaurant critic judging a cake. Bright, light, precise voice. Deadpan comedy." },
    "en": { "engine": "eleven", "voice": "EXAVITQu4vr4xnSDxMaL" } }
 },
 "lines": {
  "b1": { "who": "b1", "he": "ים? אנחנו עושים רק פרפרים.", "en": "The sea? We only do butterflies." },
  "b2": { "who": "b2", "he": "שלוש קומות זה רק לחתונות.", "en": "Three tiers is for weddings only." },
  "b3": { "who": "b3", "he": "משלוח בשישי? גברת, זה שישי.", "en": "Delivery on Friday? Ma'am, it's Friday." },
  "vo": { "who": "narrator", "he": "הבקשה מתפרקת לחלקים, והקונסיירז׳ מחפש מי שיעשה כל חלק.",
    "he_say": "הבקשה מתפרקת לחלקים, והקונסיירז' מחפש מי שיעשה כל חלק.",
    "en": "The request breaks into parts, and the concierge looks for whoever can make each one." },
  "kid": { "who": "kid", "he": "הוא צריך עוד זרוע אחת.", "en": "He needs one more arm." },
  "end": { "who": "narrator", "he": "מה שתרצו. בדיוק כמו שתרצו. אחד-לב-אחד.", "en": "Whatever you want. Exactly how you want it. One love one." }
 }
};
window.STR = {
  hook: { he: "הבת שלי ביקשה<br>עוגה בנושא ים", en: "My daughter asked for<br>a sea-themed cake" },
  shop1: { he: "קונדיטוריה", en: "Bakery" },
  bad: { he: "🐙 ?", en: "🐙 ?" },
  or: { he: "או", en: "Or" },
  label: { he: "בקשה חדשה", en: "New request" },
  text: { he: "עוגת יום הולדת בשלוש קומות לבת שלי, בנושא ים, עם משלוח עד הבית ביום שישי.",
    en: "A three-tier sea-themed birthday cake for my daughter, delivered to our door on Friday." },
  tag1: { he: "אפייה ועיצוב עוגות", en: "Cake baking & design" },
  tag2: { he: "משלוח", en: "Delivery" },
  tag3: { he: "יום שישי · עד הבית", en: "Friday · to the door" },
  found: { he: "3 בעלי מקצוע מתאימים", en: "3 matching professionals" },
  approved: { he: "אישרתם ✓ מתחילים", en: "Approved ✓ starting" },
  l1: { he: "מה שתרצו.", en: "Whatever you want." },
  l2: { he: "בדיוק כמו שתרצו.", en: "Exactly how you want it." },
  cta: { he: "1lev1.com/made-for-you", en: "1lev1.com/made-for-you" },
  note: { he: "אפשר להתחיל לכתוב בלי להירשם · הבקשה עצמה בחינם", en: "Start writing without signing up · the request itself is free" }
};
