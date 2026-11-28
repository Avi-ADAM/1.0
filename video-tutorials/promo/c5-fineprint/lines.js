// C5 "האותיות הקטנות" — every spoken line, both languages. _reel/voice.py reads the LINES block (strict JSON).
// The promise is the /made-for-you page's own: madeForYou.promise.p3t / p3d. The button is concierge.wp.approve.
window.LINES = {
 "voices": {
  "narrator": { "he": { "engine": "eleven" }, "en": { "engine": "gemini", "voice": "Charon",
    "style": "Warm, confident narrator of a short social video. Natural pace, friendly, not salesy." } },
  "her": { "engine": "eleven", "voice": "cgSgspJ2msm6clMCkdW9" }
 },
 "lines": {
  "cat": { "who": "her", "he": "רגע. וגם החתול שלי?!", "he_say": "[shocked] רגע. [gasps] וגם החתול שלי?!", "en": "Wait. My cat too?!", "en_say": "[shocked] Wait. [gasps] My cat too?!" },
  "vo": { "who": "narrator", "he": "רואים את כל ההצעה, ומאשרים רק את מה שמתאים. עד ה׳כן׳ שלכם, שום התחייבות.",
    "he_say": "רואים את כל ההצעה, ומאשרים רק את מה שמתאים. עד הכן שלכם, שום התחייבות.",
    "en": "You see the whole proposal, and approve only what fits. Until your yes, no commitment." },
  "end": { "who": "narrator", "he": "שום דבר לא זז בלי הכן שלך. אחד-לב-אחד.", "en": "Nothing moves without your yes. One love one." }
 }
};
window.STR = {
  hook: { he: "קראתי את החוזה.<br>בפעם הבאה אני מביאה מיקרוסקופ", en: "I read the contract.<br>Next time I'm bringing a microscope" },
  c1: { he: "הסכם שירות", en: "Service Agreement" },
  c2: { he: "הצדדים מסכימים כי השירות יינתן כמפורט להלן.", en: "The parties agree that the service will be provided as set out below." },
  c3: { he: "המחיר אינו כולל חומרים, הובלה, מע״מ ומצב רוח.", en: "The price excludes materials, transport, tax and mood." },
  c4: { he: "מועד הביצוע ייקבע לפי שיקול דעתו הבלעדי של הספק.", en: "The timing is at the supplier's sole discretion." },
  c5: { he: "ביטול יחייב דמי ביטול בגובה ההזמנה ועוד קצת.", en: "Cancelling costs the full order, plus a bit." },
  c6: { he: "הלקוח מוותר מראש על כל טענה, כולל טענות שעוד לא חשב עליהן.", en: "The customer waives every claim, including ones not yet thought of." },
  c7: { he: "וגם החתול שלך.", en: "And your cat." },
  inC: { he: "בקונסיירז׳", en: "In the concierge" },
  title: { he: "הצעה: צביעת דירה", en: "Proposal: painting the flat" },
  from: { he: "מאת דנה · צבעית", en: "From Dana · painter" },
  r1: { he: "צביעת 3 חדרים", en: "Painting 3 rooms" }, v1: { he: "3 ימי עבודה", en: "3 work days" },
  r2: { he: "חומרים", en: "Materials" }, v2: { he: "כלולים", en: "Included" },
  r3: { he: "מתי", en: "When" }, v3: { he: "12–14 בדצמבר", en: "Dec 12–14" },
  tot: { he: "סה״כ", en: "Total" }, p: { he: "₪5,100", en: "$1,400" },
  approve: { he: "אישור ›", en: "Approve ›" },
  done: { he: "אישרתם ✓", en: "Approved ✓" },
  l1: { he: "שום דבר לא זז", en: "Nothing moves" },
  l2: { he: "בלי ה״כן״ שלך.", en: "without your “yes”." },
  cta: { he: "1lev1.com/made-for-you", en: "1lev1.com/made-for-you" },
  note: { he: "אפשר להתחיל לכתוב בלי להירשם · הבקשה עצמה בחינם", en: "Start writing without signing up · the request itself is free" }
};
