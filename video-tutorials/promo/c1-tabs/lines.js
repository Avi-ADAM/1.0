// C1 "14 טאבים" — every spoken line, both languages. _reel/voice.py reads the LINES block (strict JSON).
// Characters on ElevenLabs v3 (default voices open on the free key); `*_say` may carry v3 audio tags.
window.LINES = {
 "voices": {
  "narrator": { "he": { "engine": "eleven" }, "en": { "engine": "gemini", "voice": "Charon",
    "style": "Warm, confident narrator of a short social video. Natural pace, friendly, not salesy." } },
  "guy": { "engine": "eleven", "voice": "IKne3meq5aSn9XLyUdCD" },
  "t1": { "engine": "eleven", "voice": "nPczCjzI2devNBz1zQrb" },
  "t2": { "engine": "eleven", "voice": "onwK4e9ZLuTAKqWW03F9" },
  "t3": { "engine": "eleven", "voice": "bIHbv24MWmeRgasZH58o" }
 },
 "lines": {
  "t1": { "who": "t1", "he": "אני יכול להגיע בין שמונה לשש.", "he_say": "[cheerful] אני יכול להגיע בין שמונה לשש.",
    "en": "I can come between eight and six.", "en_say": "[cheerful] I can come between eight and six." },
  "t2": { "who": "t2", "he": "תשלח תמונה של המדבקה.", "he_say": "[bored] תשלח תמונה של המדבקה.",
    "en": "Send me a photo of the sticker.", "en_say": "[bored] Send me a photo of the sticker." },
  "t3": { "who": "t3", "he": "אחי, זה גז. זה תמיד גז.", "he_say": "[confidently] אחי, זה גז. [laughs] זה תמיד גז.",
    "en": "Bro, it's the gas. It's always the gas.", "en_say": "[confidently] Bro, it's the gas. [laughs] It's always the gas." },
  "vo": { "who": "narrator", "he": "כותבים מה צריך, כמו הודעה לחבר. והקונסיירז׳ מחפש מי יכול.",
    "he_say": "כותבים מה צריך, כמו הודעה לחבר. והקונסיירז' מחפש מי יכול.",
    "en": "Write what you need, like a message to a friend. The concierge looks for who can do it." },
  "guy": { "who": "guy", "he": "...זה גז?", "he_say": "[whispers] ...זה גז?", "en": "...is it the gas?", "en_say": "[whispers] ...is it the gas?" },
  "end": { "who": "narrator", "he": "מבקשים, לא מחפשים. אחד-לב-אחד.", "en": "Ask, don't search. One love one." }
 }
};
window.STR = {
  hook: { he: "רציתי רק מישהו<br>שיתקן את המזגן", en: "All I wanted was someone<br>to fix the AC" },
  q: { he: "טכנאי מזגנים מומלץ", en: "recommended AC technician" },
  tech: { he: "טכנאי", en: "Technician" },
  or: { he: "או", en: "Or" },
  label: { he: "בקשה חדשה", en: "New request" },
  text: { he: "המזגן בסלון מטפטף, אני בבית אחרי חמש.", en: "The living room AC is dripping, I'm home after five." },
  tag1: { he: "טכנאי מזגנים", en: "AC technician" },
  tag2: { he: "ביקור בבית · אחרי 17:00", en: "Home visit · after 5 pm" },
  offer: { he: "הצעה חדשה · טכנאי מזגנים", en: "New proposal · AC technician" },
  l1: { he: "מבקשים,", en: "Ask," },
  l2: { he: "לא מחפשים.", en: "don't search." },
  cta: { he: "1lev1.com/made-for-you", en: "1lev1.com/made-for-you" },
  note: { he: "אפשר להתחיל לכתוב בלי להירשם · הבקשה עצמה בחינם", en: "Start writing without signing up · the request itself is free" }
};
