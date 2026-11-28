// R2 "איפה הכפתור של הלא" — every spoken line, both languages. _reel/voice.py reads the LINES block (strict JSON).
// The in-app moment is a resource proposal (lev card pma.svelte): its footer is chat · negotiate · approve, no decline.
window.LINES = {
 "voices": {
  "narrator": { "he": { "engine": "eleven" }, "en": { "engine": "gemini", "voice": "Charon",
    "style": "Warm, confident narrator of a short social video. Natural pace, friendly, not salesy." } },
  "nay": { "engine": "eleven", "voice": "TX3LPaxmHKxFdv7VOQHJ" },
  "a": { "engine": "eleven", "voice": "XrExE9yKIg1WjnnlVkGX" },
  "b": { "engine": "eleven", "voice": "nPczCjzI2devNBz1zQrb" },
  "c": { "engine": "eleven", "voice": "EXAVITQu4vr4xnSDxMaL" }
 },
 "lines": {
  "q1": { "who": "a", "he": "נשנה את הלוגו?", "he_say": "[upbeat] נשנה את הלוגו?", "en": "Shall we change the logo?", "en_say": "[upbeat] Shall we change the logo?" },
  "no": { "who": "nay", "he": "לא.", "he_say": "[flatly] לא.", "en": "No.", "en_say": "[flatly] No." },
  "q2": { "who": "b", "he": "נעלה מחיר?", "en": "Raise the price?" },
  "q3": { "who": "c", "he": "נזמין פיצה?", "he_say": "[hopeful] נזמין פיצה?", "en": "Order pizza?", "en_say": "[hopeful] Order pizza?" },
  "q4": { "who": "a", "he": "אתה בכלל הקשבת?", "he_say": "[exasperated] אתה בכלל הקשבת?", "en": "Were you even listening?", "en_say": "[exasperated] Were you even listening?" },
  "where": { "who": "nay", "he": "איפה ה... איפה הלא?", "he_say": "[mumbling] איפה ה... [confused] איפה הלא?", "en": "Where's the... where's the no?", "en_say": "[mumbling] Where's the... [confused] where's the no?" },
  "vo": { "who": "narrator", "he": "בהצעה ברקמה אין לא. מאשרים, מדברים, או מציעים גרסה אחרת.",
    "he_say": "בהצעה בָּרִקְמָה אין לא. מאשרים, מדברים, או מציעים גרסה אחרת.",
    "en": "A proposal in a rikma has no no. You approve, talk it over, or propose another version." },
  "huh": { "who": "nay", "he": "רגע... הסכמתי למשהו?", "he_say": "[mouth full] רגע... [confused] הסכמתי למשהו?", "en": "Wait... did I just agree to something?", "en_say": "[mouth full] Wait... [confused] did I just agree to something?" },
  "end": { "who": "narrator", "he": "ברקמה אין לא. יש אז מה כן. אחד-לב-אחד.", "he_say": "בָּרִקְמָה אין לא. יש, אז מה כן. אחד-לב-אחד.",
    "en": "In a rikma there's no no. There's what, then. One love one." }
 }
};
window.STR = {
  hook: { he: "בכל שותפות<br>יש אחד כזה", en: "Every partnership<br>has one of these" },
  nay: { he: "גיל", en: "Gil" }, a: { he: "מאיה", en: "Maya" }, b: { he: "רון", en: "Ron" }, c: { he: "שירה", en: "Shira" },
  then: { he: "ואז הם עברו<br>לרקמה", en: "Then they moved<br>to a rikma" },
  rk: { he: "רקמה: הסטודיו", en: "Rikma: The Studio" },
  kind: { he: "הצעה למשאב", en: "Resource proposal" },
  res: { he: "פיצה לישיבה של יום שלישי", en: "Pizza for Tuesday's meeting" },
  by: { he: "הציעה: שירה", en: "Proposed by Shira" },
  amt: { he: "₪180 · 3 מגשים", en: "$50 · 3 trays" },
  bChat: { he: "צפייה בדיון", en: "View discussion" },
  bNego: { he: "משא ומתן", en: "Negotiate" },
  bOk: { he: "אישור", en: "Approve" },
  counter: { he: "פיצה. אבל חצי בלי זיתים.", en: "Pizza. But half without olives." },
  ver2: { he: "גרסה 2 · גיל", en: "Version 2 · Gil" },
  signed: { he: "כולם אישרו ✓", en: "Everyone approved ✓" },
  l1: { he: "ברקמה אין ״לא״.", en: "In a rikma there's no “no”." },
  l2: { he: "יש ״אז מה כן״.", en: "There's “what, then”." },
  cta: { he: "1lev1.com/partnership", en: "1lev1.com/partnership" }
};
