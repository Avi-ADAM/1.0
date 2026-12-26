// Every spoken line of the reel. `he` is what the screen says, `he_say` how it is read aloud.
// video-tutorials/promo/_reel/voice.py reads the LINES block (strict JSON); see remotion/README.md.
window.LINES = {
 "voices": {
  "narrator": {
   "he": {
    "engine": "eleven"
   }
  }
 },
 "lines": {
  "hook": {
   "who": "narrator",
   "he": "המקדחה שלך יכולה לעבוד בשבילך. פעמיים."
  },
  "s1": {
   "who": "narrator",
   "he": "כמה כסף יושב אצלכם במחסן ולא עובד?"
  },
  "s2": {
   "who": "narrator",
   "he": "מקדחה, סולם, חדר ריק. וגם המיומנויות שלכם: לנקות, להסיע, לבשל, לתקן.",
   "he_say": "מקדחה, סולם, חֶדֶר רֵיק. וגם המיומנויות שלכם: לנקות, להסיע, לבשל, לתקן."
  },
  "s3": {
   "who": "narrator",
   "he": "רקמה קבועה: מביאים משאב או לוקחים משימה, ומקבלים חלק בהכנסות."
  },
  "s4": {
   "who": "narrator",
   "he": "או מדי פעם דרך הקונסיירז': החדר של אחד, הניקיון של שנייה, ההסעה של שלישי.",
   "he_say": "או מדי פעם דרך הקוֹנְסְיֶרְז': החדר של אחד, הניקיון של שנייה, ההסעה של שלישי."
  },
  "end": {
   "who": "narrator",
   "he": "מה שיש לכם כבר שווה משהו",
   "he_say": "מה שיש לכם כבר שווה משהו. אחד-לב-אחד."
  }
 }
};
