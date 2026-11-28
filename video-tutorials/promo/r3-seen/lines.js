// R3 "נראה 14:02" — every spoken line, both languages. _reel/voice.py reads the LINES block (strict JSON).
window.LINES = {
 "voices": {
  "narrator": { "he": { "engine": "eleven" }, "en": { "engine": "gemini", "voice": "Charon",
    "style": "Warm, confident narrator of a short social video. Natural pace, friendly, not salesy." } },
  "dan": { "engine": "gemini", "voice": "Puck", "tempo": 1.12, "style": "A tanned guy just back from vacation, suitcase in hand, puzzled. Comic timing." },
  "noa": { "engine": "gemini", "voice": "Aoede", "tempo": 1.12, "style": "A woman typing on her laptop, not looking up, calm and deadpan. One dry word." }
 },
 "lines": {
  "vo": { "who": "narrator", "he": "כל רקמה קובעת לעצמה כמה זמן מחכים לתשובה. מי שלא ענה, הסכים.",
    "he_say": "כל רִקְמָה קובעת לעצמה כמה זמן מחכים לתשובה. מי שלא ענה, הסכים.",
    "en": "Every rikma sets how long it waits for an answer. Whoever didn't answer, agreed." },
  "d1": { "who": "dan", "he": "מי אישר את זה?", "en": "Who approved this?" },
  "n1": { "who": "noa", "he": "אתה.", "en": "You did." },
  "d2": { "who": "dan", "he": "האמת... יש לי טעם טוב.", "en": "Honestly... I have great taste.",
    "style": "The same guy, looking at the new logo again, slowly pleased with himself. Comic." },
  "end": { "who": "narrator", "he": "ברקמה, גם השתיקה שלך עובדת. אחד-לב-אחד.", "he_say": "בָּרִקְמָה, גם השתיקה שלך עובדת. אחד-לב-אחד.",
    "en": "In a rikma, even your silence gets work done. One love one." }
 }
};
window.STR = {
  hook: { he: "שלחת הצעה לשותף.<br>הוא ראה.", en: "You sent your partner a proposal.<br>He saw it." },
  dan: { he: "דני", en: "Danny" },
  seen: { he: "נראה לאחרונה היום ב-14:02", en: "last seen today at 14:02" },
  msg: { he: "מה דעתך על הלוגו החדש? 👇", en: "What do you think of the new logo? 👇" },
  d1: { he: "יום 1", en: "Day 1" }, d4: { he: "יום 4", en: "Day 4" }, d12: { he: "יום 12", en: "Day 12" }, d30: { he: "יום 30", en: "Day 30" },
  active: { he: "פעיל לפני 2 דק׳", en: "active 2 min ago" },
  same: { he: "אותו דבר,<br>ברקמה", en: "The same thing,<br>in a rikma" },
  rk: { he: "רקמה: קפה פינה", en: "Rikma: Corner Café" },
  prop: { he: "הצעה: לוגו חדש", en: "Proposal: a new logo" },
  by: { he: "הציעה: נועה", en: "Proposed by Noa" },
  left: { he: "הזמן לתגובה", en: "Time to respond" },
  signed: { he: "חתמו", en: "Signed" },
  waiting: { he: "דני · עוד לא ענה", en: "Danny · hasn't answered" },
  approved: { he: "אושר ✓", en: "Approved ✓" },
  silent: { he: "השעון של הרקמה הסתיים — השתיקה נספרה כהסכמה", en: "The rikma's clock ran out — silence counted as yes" },
  l1: { he: "ברקמה,", en: "In a rikma," },
  l2: { he: "גם השתיקה שלך עובדת.", en: "even your silence gets work done." },
  cta: { he: "1lev1.com/partnership", en: "1lev1.com/partnership" }
};
