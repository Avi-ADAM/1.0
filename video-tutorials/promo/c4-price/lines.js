// C4 "המחיר הוא המחיר" — every spoken line, both languages. _reel/voice.py reads the LINES block (strict JSON).
// The two buttons are the concierge's real ones: concierge.neg_counter / concierge.neg_approve.
window.LINES = {
 "voices": {
  "narrator": { "he": { "engine": "eleven" }, "en": { "engine": "gemini", "voice": "Charon",
    "style": "Warm, confident narrator of a short social video. Natural pace, friendly, not salesy." } },
  "pro": { "engine": "eleven", "voice": "JBFqnCBsd6RMkjVDRZzb" },
  "her": { "engine": "eleven", "voice": "XrExE9yKIg1WjnnlVkGX" }
 },
 "lines": {
  "price": { "who": "pro", "he": "המחיר הוא המחיר.", "he_say": "[flatly] המחיר הוא המחיר.", "en": "The price is the price.", "en_say": "[flatly] The price is the price." },
  "q1": { "who": "her", "he": "ואם בלי האי?", "he_say": "[hopeful] ואם בלי האי?", "en": "What if we skip the island?", "en_say": "[hopeful] What if we skip the island?" },
  "q2": { "who": "her", "he": "ואם אני צובעת לבד?", "he_say": "[trying] ואם אני צובעת לבד?", "en": "What if I do the painting?", "en_say": "[trying] What if I do the painting?" },
  "q3": { "who": "her", "he": "ואם בעוד חודש?", "he_say": "[desperate] ואם בעוד חודש?", "en": "What if it's next month?", "en_say": "[desperate] What if it's next month?" },
  "up": { "who": "pro", "he": "...המחיר עלה.", "he_say": "[pause] המחיר עלה.", "en": "...the price went up.", "en_say": "[pause] The price went up." },
  "vo": { "who": "narrator", "he": "לא אוהבים משהו בהצעה? מציעים גרסה משלכם. זה חוזר עד ששניכם חותמים על אותה אחת.",
    "en": "Don't like something in the proposal? Propose your own version. It goes back and forth until you both sign the same one." },
  "huh": { "who": "pro", "he": "רגע... היא שאלה, ואני הסכמתי?", "he_say": "[confused] רגע... היא שאלה, ואני הסכמתי?",
    "en": "Wait... she asked, and I agreed?", "en_say": "[confused] Wait... she asked, and I agreed?" },
  "end": { "who": "narrator", "he": "לא קח או תעזוב. בוא נסגור. אחד-לב-אחד.", "en": "Not take it or leave it. Let's close it. One love one." }
 }
};
window.STR = {
  hook: { he: "כל מי ששיפץ פעם מטבח<br>מכיר את המשפט הזה", en: "Anyone who's ever redone a kitchen<br>knows this line" },
  pro: { he: "יוסי · קבלן", en: "Joe · contractor" },
  her: { he: "מיכל", en: "Michelle" },
  inC: { he: "בקונסיירז׳", en: "In the concierge" },
  title: { he: "הצעה: שיפוץ מטבח", en: "Proposal: kitchen renovation" },
  from: { he: "מאת יוסי · קבלן", en: "From Joe · contractor" },
  r1: { he: "ארונות ומשטח", en: "Cabinets & countertop" },
  r2: { he: "אי מטבח", en: "Kitchen island" },
  r3: { he: "התחלה", en: "Start" },
  d1: { he: "1 בדצמבר", en: "Dec 1" }, d2: { he: "1 בינואר", en: "Jan 1" },
  tot: { he: "סה״כ", en: "Total" },
  p1: { he: "₪48,000", en: "$13,000" }, p2: { he: "₪41,000", en: "$11,000" },
  ver: { he: "גרסה", en: "Version" },
  counter: { he: "הצעה נגדית", en: "Counter-proposal" },
  approve: { he: "✓ אישור הגרסה", en: "✓ Approve these terms" },
  both: { he: "שניכם חתמתם על גרסה 2", en: "You both signed version 2" },
  l1: { he: "לא ״קח או תעזוב״.", en: "Not “take it or leave it”." },
  l2: { he: "״בוא נסגור״.", en: "“Let's close it.”" },
  cta: { he: "1lev1.com/made-for-you", en: "1lev1.com/made-for-you" },
  note: { he: "אפשר להתחיל לכתוב בלי להירשם · הבקשה עצמה בחינם", en: "Start writing without signing up · the request itself is free" }
};
