/**
 * The words of /what-stays-with-you: a DRAFT, in Hebrew only.
 *
 * Kept out of `src/lib/translations` on purpose. It speaks about Israeli law and
 * tax, no lawyer or accountant has read it yet, and every correction would have
 * to be made in every language of the site. Once the text is approved it moves to a
 * `partnerDuties` namespace, and the page leaves SINGLE_LANGUAGE_ROUTES
 * (`$lib/server/seo/ugcIndex.js`).
 *
 * What it says about the site was checked in the code on 2026-12-27:
 *   measuring, the split   src/lib/revenue/memberShares.ts, coverSplit.ts
 *   silence, a new partner src/lib/nego/negoGate.ts, src/routes/api/timegrama/
 *   transfers are recorded src/lib/server/money/transfer.ts (no payment provider in src/)
 *   receipts are not made  docs/tbd/PLAN_AUTO_RECEIPTS.md (a plan, no code)
 *   value is not a wage    common.valueNotice in the translations
 * If one of these changes, this page changes with it.
 *
 * `check` marks what a professional must confirm: 'law' or 'tax'.
 * `source` is a key of SOURCES.
 */

export const DOES = [
  {
    name: 'מודד',
    text: 'שעות, כסף וציוד נרשמים לפי השווי שהוסכם עליו ברקמה.'
  },
  {
    name: 'מחשב',
    text: 'קודם מכסים את מה שהובא ועוד לא כוסה. מה שנשאר מתחלק לפי כל מה שהובא מההתחלה.'
  },
  {
    name: 'רושם הסכמות',
    text: 'מה הוצע, מי ענו ומתי. ברוב ההחלטות, שתיקה עד סוף זמן התגובה נחשבת הסכמה. שותפות חדשה מתחילה רק אחרי "כן" מפורש של לפחות אדם אחד מהרקמה.'
  },
  {
    name: 'רושם העברות',
    text: 'מה נשלח, מה הגיע, ומה עוד מחכה לאישור.'
  }
];

export const DOES_NOT = [
  {
    name: 'לא מחזיק כסף ולא מעביר אותו',
    text: 'הכסף עובר ישירות בין אנשים. בחנות שמחוברת לרקמה, הלקוחות משלמים לחשבון של החנות.'
  },
  {
    name: 'לא מוציא קבלות וחשבוניות',
    text: 'גם כשמכירה נרשמת כאן, המסמך ללקוח יוצא מחוץ לאתר.'
  },
  {
    name: 'לא מחשב מס ולא מדווח לרשויות',
    text: 'הסכומים כאן הם לפני מס.'
  },
  {
    name: 'לא פותח עסק',
    text: 'פתיחת רקמה היא לא רישום של שותפות, חברה או עמותה.'
  },
  {
    name: 'לא מעסיק',
    text: 'הסכום שליד משימה הוא שווי בתוך הרקמה. הוא לא שכר, ואין הבטחה שיגיע.'
  },
  {
    name: 'לא מחליף הסכם כתוב',
    text: 'יש כאן מספרים מוסכמים, שאפשר להכניס להסכם.'
  }
];

export const YOURS = [
  {
    q: 'מי מוציא קבלה ללקוח?',
    a: [
      'העסק שקיבל את הכסף. כל בעל עסק חייב להוציא קבלה כשהתשלום מתקבל. עוסק פטור מוציא קבלה, ולא חשבונית מס.',
      'לכן כדאי להסכים לפני המכירה הראשונה: העסק של מי מוכר?'
    ],
    source: ['receipt'],
    check: 'tax',
    ask: 'מה עושים כשלמי שקיבלו את הכסף אין עסק רשום, ואיזה מסמך עובר בין השותפים כשמחלקים.'
  },
  {
    q: 'מי משלם מס?',
    a: [
      'החלוקה באתר היא חישוב פנימי, והיא לא דיווח. על ההכנסה מדווחים מחוץ לאתר: למס הכנסה, למע"מ ולביטוח לאומי.',
      'בשותפות, כל שותף מצרף לדוח השנתי למס הכנסה דוח על קיום שותפות (טופס 1504). מי שמתחילים לעבוד כעצמאים מודיעים על כך לביטוח לאומי מיד.'
    ],
    source: ['form1504', 'btl'],
    check: 'tax',
    ask: 'אם לרקמה צריך תיק משלה, ומתי נוצר המס: כשהמכירה נכנסת, או כשמחלקים.'
  },
  {
    q: 'מה קורה אם אין הכנסה?',
    a: [
      'אין מה לחלק, והאתר לא רושם חוב בין השותפים. מה שעוד לא כוסה נשאר רשום ומחכה להכנסה הבאה. אם היא לא תגיע, הוא לא ישולם.',
      'הלוואות, חובות לספקים והחזרים ללקוחות הם מחוץ לחישוב. צריך להסכים מראש מי נושא בהם.'
    ],
    check: 'law',
    ask: 'מי אחראי לחוב שנשאר כשהרקמה נסגרת.'
  },
  {
    q: 'האם הרקמה היא שותפות לפי החוק?',
    a: [
      'ייתכן שכן, גם בלי שנרשמתם. לפי פקודת השותפויות, אנשים שמנהלים יחד עסק כדי להפיק רווחים הם בקשרי שותפות, וקבלת חלק מרווחי העסק היא ראיה לכאורה לכך.',
      'אם זו שותפות, יש לזה שתי תוצאות חשובות. שותפות שהוקמה כדי לנהל עסק חייבת ברישום אצל רשם השותפויות. וכל שותף אחראי לחובות שלה, יחד עם האחרים וגם לבד.',
      'שותפויות שפתחו תיק במע"מ ולא נרשמו אצל הרשם יכולות להסדיר את הרישום עד 31.3.2027.'
    ],
    source: ['partnership', 'registrar'],
    check: 'law',
    ask: 'אם הרקמה שלכם היא שותפות כזו, ומה זה אומר על מי שהצטרפו רק למשימה אחת.'
  },
  {
    q: 'האם יש ברקמה יחסי עבודה?',
    a: [
      'האתר לא קובע את זה, וגם מה שכתוב ביניכם לא קובע לבדו. בודקים איך עובדים בפועל: למשל, אם האדם משולב בעסק כמו כל עובד, או שיש לו עסק עצמאי משלו.',
      'לכן ייתכן שמי שעבדו שעות ולא קיבלו כלום ייחשבו עובדים, גם אם הוסכם על חלק ברווחים.'
    ],
    source: ['employment'],
    check: 'law',
    ask: 'איך לכתוב את ההסכם כשרוב העבודה של אדם היא ברקמה אחת.'
  },
  {
    q: 'האם מה שהוסכם כאן מחייב?',
    a: [
      'הרישום מראה מה הוצע ומה הוסכם. לפי חוק החוזים, חוזה יכול להיות גם בעל פה או בצורה אחרת, ולכן גם הסכמה באתר יכולה לחייב.',
      'אותו חוק אומר שמי שמציע לא יכול לקבוע לבד ששתיקה היא הסכמה. כאן כלל השתיקה ידוע לכולם מראש, אבל עוד לא נבדק אם זה מספיק. כשמשהו חשוב, כדאי לבקש "כן" מפורש.'
    ],
    source: ['contracts'],
    check: 'law',
    ask: 'אם ההסכמה מראש לכלל השתיקה תקפה, ובאילו החלטות לא כדאי לסמוך עליה.'
  },
  {
    q: 'ומה אם לא מסכימים?',
    a: [
      'הדרך של 1💗1 היא לדבר, ולהציע גרסה מדויקת יותר, עד שיש הסכמה. בהצהרה שבהרשמה כתוב שעדיף לוותר על כסף מאשר לכפות.',
      'זו הבטחה הדדית בין אנשים. האתר לא שופט ולא אוכף.'
    ],
    check: 'law',
    ask: 'אם ההצהרה משנה משהו בזכויות לפי החוק.'
  }
];

export const AGREE_FIRST = [
  'העסק של מי מוכר ומוציא קבלות.',
  'מי נושא בהוצאות ובהפסדים.',
  'כמה שומרים בצד למס לפני שמחלקים.',
  'מה קורה בעזיבה.',
  'של מי השם, הקוד, העיצוב ורשימת הלקוחות.'
];

export const ADVICE = [
  {
    name: 'ייעוץ חשבונאי או ייעוץ מס',
    when: [
      'לפני המכירה הראשונה.',
      'כשיותר מאדם אחד מקבל כסף מלקוחות.',
      'כשהמכירות של עוסק פטור מתקרבות לתקרה: 122,833 ₪ בשנת 2026.'
    ],
    source: ['exempt']
  },
  {
    name: 'ייעוץ משפטי',
    when: [
      'לפני הלוואה, שכירות או חוזה עם ספק.',
      'כשרוב העבודה של אדם היא ברקמה אחת.',
      'כשיש קוד, מותג או נכס ששווים כסף.',
      'לפני שנכנסים משקיעים.'
    ]
  }
];

/** Read on 2026-12-27. `official`: a state site; the rest is a public guide that is not one. */
export const SOURCES = {
  receipt: {
    label: 'כל זכות: הוצאת חשבונית מס, חשבונית עסקה וקבלה',
    href: 'https://www.kolzchut.org.il/he/%D7%94%D7%95%D7%A6%D7%90%D7%AA_%D7%97%D7%A9%D7%91%D7%95%D7%A0%D7%99%D7%AA_%D7%9E%D7%A1,_%D7%97%D7%A9%D7%91%D7%95%D7%A0%D7%99%D7%AA_%D7%A2%D7%A1%D7%A7%D7%94_%D7%95%D7%A7%D7%91%D7%9C%D7%94',
    official: false
  },
  form1504: {
    label: 'רשות המסים: דוח על קיום שותפות (טופס 1504)',
    href: 'https://www.gov.il/he/service/itc1504',
    official: true
  },
  btl: {
    label: 'ביטוח לאומי: פתיחת תיק עצמאי',
    href: 'https://www.btl.gov.il/Insurance/National%20Insurance/type_list/Self_Employed/Pages/howtoregister.aspx',
    official: true
  },
  partnership: {
    label: 'הכנסת: פקודת השותפויות, סעיפים 1, 2 ו-20 (נוסח 1975)',
    href: 'https://fs.knesset.gov.il/8/law/8_lsr_vn_525759.pdf',
    official: true
  },
  registrar: {
    label: 'רשות התאגידים: שאלות ותשובות על רישום שותפות',
    href: 'https://www.gov.il/he/pages/partnership_registration_qa',
    official: true
  },
  employment: {
    label: 'כל זכות: קביעת קיומם של יחסי עובד-מעסיק',
    href: 'https://www.kolzchut.org.il/he/%D7%A7%D7%91%D7%99%D7%A2%D7%AA_%D7%A7%D7%99%D7%95%D7%9E%D7%9D_%D7%A9%D7%9C_%D7%99%D7%97%D7%A1%D7%99_%D7%A2%D7%95%D7%91%D7%93-%D7%9E%D7%A2%D7%A1%D7%99%D7%A7',
    official: false
  },
  contracts: {
    label: 'הכנסת: חוק החוזים (חלק כללי), סעיפים 6 ו-23 (נוסח 1973)',
    href: 'https://fs.knesset.gov.il/7/law/7_lsr_208381.pdf',
    official: true
  },
  exempt: {
    label: 'רשות המסים: פתיחת תיק עוסק פטור',
    href: 'https://www.gov.il/he/service/request-open-exempt-dealer-via-internet',
    official: true
  }
};
