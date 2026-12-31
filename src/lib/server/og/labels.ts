/**
 * The words on a share card, in the five interface languages.
 *
 * Server-only, so they live here rather than in a translation namespace: a
 * card is rendered once per (object, language) and cached, and the client never
 * needs these strings. Wording follows the pages the cards point at —
 * `demand.json` for pools, the wish page for wishes — so what a reader sees in
 * WhatsApp is what they find after the tap.
 *
 * Numbers are interpolated as separate nodes wherever a sentence mixes a figure
 * with RTL text (see cards.ts), so no label here carries a `7/10`-style
 * fragment that a bidi algorithm might flip.
 */

import type { Locale } from '$lib/i18n/locales.js';
import { CODES } from '$lib/i18n/locales.js';
export type OgLang = Locale;

export const OG_LANGS: OgLang[] = [...CODES];

export const isRtlLang = (lang: OgLang): boolean => lang === 'he' || lang === 'ar';

/** Normalise whatever arrived in `?lang=` to a supported language (Hebrew is the site default). */
export function ogLang(raw: string | null | undefined): OgLang {
  const l = String(raw ?? '').toLowerCase().slice(0, 2);
  return (OG_LANGS as string[]).includes(l) ? (l as OgLang) : 'he';
}

type Labels = {
  brand: string;
  kindMaagad: string;
  kindWish: string;
  households: string;
  ofSigned: (min: number) => string;
  daysLeft: (n: number) => string;
  lastDay: string;
  until: (date: string) => string;
  moreToGo: (n: number) => string;
  thresholdReached: string;
  activated: string;
  lookingForSupplier: string;
  signIndividually: string;
  /** The pool page's `join_note`: joining is soft, only a signature binds. */
  joinSoft: string;
  online: string;
  frequency: Record<'weekly' | 'biweekly' | 'monthly', string>;
  per: Record<'weekly' | 'biweekly' | 'monthly', string>;
  offersN: (n: number) => string;
  by: (name: string) => string;
  /** The words after the big figure: `offers to help` — the number is its own node. */
  proposalsWord: (n: number) => string;
  noProposals: string;
  tasksN: (n: number) => string;
  resourcesN: (n: number) => string;
  budget: string;
  flexibleDate: string;
  canYouHelp: string;
  fulfilled: string;
  /** Open mission (PLAN_CONVERSION_FUNNEL C5.1). */
  kindMission: string;
  hoursWord: (n: number) => string;
  worth: (amount: string) => string;
  inRikma: (name: string) => string;
  applyLead: string;
  /** A rikma's public page (/project/<id>, /r/<slug>). */
  kindRikma: string;
  /** The words after the big figure of open missions — the number is its own node. */
  openMissionsWord: (n: number) => string;
  partnersN: (n: number) => string;
  /** The words after the big figure of partners. */
  partnersWord: (n: number) => string;
  /** Footer of a rikma with openings: the same promise as `applyLead`. */
  joinRikmaLead: string;
  /** Footer of a rikma with no opening shown to a guest. */
  rikmaLeadQuiet: string;
};

/** Russian has three plural forms: 1 / 2–4 / 5+ (11–14 take the last). */
function ruPlural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

const LABELS: Record<OgLang, Labels> = {
  he: {
    brand: '1lev1',
    kindMaagad: 'מאגד ביקוש',
    kindWish: 'משאלה · קונסיירז׳',
    households: 'משקי בית',
    ofSigned: (min) => `מתוך ${min} חתמו`,
    daysLeft: (n) => (n === 1 ? 'נותר יום אחד' : `נותרו ${n} ימים`),
    lastDay: 'היום האחרון',
    until: (date) => `עד ${date}`,
    moreToGo: (n) => (n === 1 ? 'חסרה עוד חתימה אחת' : `חסרים עוד ${n}`),
    thresholdReached: 'הסף הושג',
    activated: 'הופעל',
    lookingForSupplier: 'מחפשים ספק - אתם יכולים לספק את זה?',
    signIndividually: 'חותמים אישית · קורה רק אם מגיעים לסף',
    joinSoft: 'הצטרפות רכה והפיכה - מתחייבים רק כשחותמים על הצעה',
    online: 'אונליין / גלובלי',
    frequency: { weekly: 'שבועי', biweekly: 'דו-שבועי', monthly: 'חודשי' },
    per: { weekly: 'לשבוע', biweekly: 'לשבועיים', monthly: 'לחודש' },
    offersN: (n) => (n === 1 ? 'הצעה אחת' : `${n} הצעות`),
    by: (name) => `מאת ${name}`,
    proposalsWord: (n) => (n === 1 ? 'הצעת עזרה' : 'הצעות עזרה'),
    noProposals: 'עדיין בלי הצעות - תהיו הראשונים',
    tasksN: (n) => (n === 1 ? 'משימה אחת' : `${n} משימות`),
    resourcesN: (n) => (n === 1 ? 'משאב אחד' : `${n} משאבים`),
    budget: 'תקציב',
    flexibleDate: 'תאריך גמיש',
    canYouHelp: 'יש לך פיסה לתת? אפשר להציע בלי התחייבות',
    fulfilled: 'התגשמה',
    kindMission: 'משימה פתוחה',
    hoursWord: (n) => (n === 1 ? 'שעה' : 'שעות'),
    worth: (amount) => `שווה ${amount} כחלק ברקמה`,
    inRikma: (name) => `ברקמה ${name}`,
    applyLead: 'אפשר להציע את עצמך · שום דבר לא מחייב עד שהרקמה חותמת',
    kindRikma: 'רקמה',
    openMissionsWord: (n) => (n === 1 ? 'משימה פתוחה' : 'משימות פתוחות'),
    partnersN: (n) => (n === 1 ? 'אדם אחד ברקמה' : `${n} שותפים`),
    partnersWord: (n) => (n === 1 ? 'אדם ברקמה' : 'שותפים'),
    joinRikmaLead: 'אפשר להצטרף · שום דבר לא מחייב עד שהרקמה חותמת',
    rikmaLeadQuiet: 'כל החלטה ברקמה נסגרת בהסכמה'
  },
  en: {
    brand: '1lev1',
    kindMaagad: 'Demand pool',
    kindWish: 'Wish · Concierge',
    households: 'households',
    ofSigned: (min) => `of ${min} signed`,
    daysLeft: (n) => (n === 1 ? '1 day left' : `${n} days left`),
    lastDay: 'last day',
    until: (date) => `until ${date}`,
    moreToGo: (n) => (n === 1 ? '1 more to go' : `${n} more to go`),
    thresholdReached: 'Threshold reached',
    activated: 'Activated',
    lookingForSupplier: 'Looking for a supplier - can you supply this?',
    signIndividually: 'Sign individually · it only happens if enough people do',
    joinSoft: 'Joining is soft and reversible - you commit only when you sign an offer',
    online: 'Online / global',
    frequency: { weekly: 'Weekly', biweekly: 'Every 2 weeks', monthly: 'Monthly' },
    per: { weekly: '/ week', biweekly: '/ 2 weeks', monthly: '/ month' },
    offersN: (n) => (n === 1 ? '1 offer' : `${n} offers`),
    by: (name) => `by ${name}`,
    proposalsWord: (n) => (n === 1 ? 'offer to help' : 'offers to help'),
    noProposals: 'No offers yet - be the first',
    tasksN: (n) => (n === 1 ? '1 task' : `${n} tasks`),
    resourcesN: (n) => (n === 1 ? '1 resource' : `${n} resources`),
    budget: 'Budget',
    flexibleDate: 'Flexible date',
    canYouHelp: 'Have a piece to give? Offer it - no commitment',
    fulfilled: 'Fulfilled',
    kindMission: 'Open mission',
    hoursWord: (n) => (n === 1 ? 'hour' : 'hours'),
    worth: (amount) => `worth ${amount} as a share of the rikma`,
    inRikma: (name) => `in the rikma ${name}`,
    applyLead: 'Offer yourself · nothing binds until the rikma signs',
    kindRikma: 'Rikma',
    openMissionsWord: (n) => (n === 1 ? 'open mission' : 'open missions'),
    partnersN: (n) => (n === 1 ? '1 partner' : `${n} partners`),
    partnersWord: (n) => (n === 1 ? 'partner' : 'partners'),
    joinRikmaLead: 'Join in · nothing binds until the rikma signs',
    rikmaLeadQuiet: 'Every decision in a rikma closes by consent'
  },
  ar: {
    brand: '1lev1',
    kindMaagad: 'تجمّع طلب',
    kindWish: 'أمنية · كونسيرج',
    households: 'أسر',
    ofSigned: (min) => `من أصل ${min} وقّعوا`,
    daysLeft: (n) => (n === 1 ? 'بقي يوم واحد' : `بقي ${n} أيام`),
    lastDay: 'اليوم الأخير',
    until: (date) => `حتى ${date}`,
    moreToGo: (n) => (n === 1 ? 'ينقص واحد' : `ينقص ${n}`),
    thresholdReached: 'تم بلوغ الحد',
    activated: 'تم التفعيل',
    lookingForSupplier: 'يبحثون عن مورّد - هل يمكنك توفير ذلك؟',
    signIndividually: 'توقيع فردي · يحدث فقط عند بلوغ الحد',
    joinSoft: 'الانضمام غير ملزم وقابل للتراجع - تلتزم فقط عند توقيع عرض',
    online: 'عبر الإنترنت / عالمي',
    frequency: { weekly: 'أسبوعي', biweekly: 'كل أسبوعين', monthly: 'شهري' },
    per: { weekly: 'أسبوعياً', biweekly: 'كل أسبوعين', monthly: 'شهرياً' },
    offersN: (n) => (n === 1 ? 'عرض واحد' : `${n} عروض`),
    by: (name) => `من ${name}`,
    proposalsWord: (n) => (n === 1 ? 'عرض مساعدة' : 'عروض مساعدة'),
    noProposals: 'لا عروض بعد - كونوا الأوائل',
    tasksN: (n) => (n === 1 ? 'مهمة واحدة' : `${n} مهام`),
    resourcesN: (n) => (n === 1 ? 'مورد واحد' : `${n} موارد`),
    budget: 'الميزانية',
    flexibleDate: 'موعد مرن',
    canYouHelp: 'هل لديك ما تقدّمه؟ اعرضه دون التزام',
    fulfilled: 'تحقّقت',
    kindMission: 'مهمة مفتوحة',
    hoursWord: (n) => (n === 1 ? 'ساعة' : 'ساعات'),
    worth: (amount) => `قيمتها ${amount} كحصة في الريكما`,
    inRikma: (name) => `في الريكما ${name}`,
    applyLead: 'يمكنك أن تعرض نفسك · لا شيء ملزم حتى توقّع الريكما',
    kindRikma: 'ريكما',
    openMissionsWord: (n) => (n === 1 ? 'مهمة مفتوحة' : 'مهام مفتوحة'),
    partnersN: (n) => (n === 1 ? 'شريك واحد' : `${n} شركاء`),
    partnersWord: (n) => (n === 1 ? 'شريك' : 'شركاء'),
    joinRikmaLead: 'يمكنك الانضمام · لا شيء ملزم حتى توقّع الريكما',
    rikmaLeadQuiet: 'كل قرار في الريكما يُتخذ بالتوافق'
  },
  ru: {
    brand: '1lev1',
    kindMaagad: 'Пул спроса',
    kindWish: 'Желание · Консьерж',
    households: 'домохозяйств',
    ofSigned: (min) => `из ${min} подписали`,
    daysLeft: (n) => (n === 1 ? 'остался 1 день' : `осталось ${n} дн.`),
    lastDay: 'последний день',
    until: (date) => `до ${date}`,
    moreToGo: (n) => `не хватает ${n}`,
    thresholdReached: 'Порог достигнут',
    activated: 'Активировано',
    lookingForSupplier: 'Ищут поставщика - можете это предложить?',
    signIndividually: 'Подпись личная · случится, только если наберётся порог',
    joinSoft: 'Присоединение ни к чему не обязывает - обязательство только при подписи предложения',
    online: 'Онлайн / глобально',
    frequency: { weekly: 'Еженедельно', biweekly: 'Раз в 2 недели', monthly: 'Ежемесячно' },
    per: { weekly: '/ нед.', biweekly: '/ 2 нед.', monthly: '/ мес.' },
    offersN: (n) => `${n} предл.`,
    by: (name) => `от ${name}`,
    proposalsWord: () => 'предл. помощи',
    noProposals: 'Пока нет предложений - будьте первыми',
    tasksN: (n) => `${n} задач`,
    resourcesN: (n) => `${n} ресурсов`,
    budget: 'Бюджет',
    flexibleDate: 'Гибкая дата',
    canYouHelp: 'Можете помочь с частью? Предложите без обязательств',
    fulfilled: 'Исполнено',
    kindMission: 'Открытая задача',
    hoursWord: () => 'ч.',
    worth: (amount) => `стоит ${amount} как доля в рикме`,
    inRikma: (name) => `в рикме «${name}»`,
    applyLead: 'Предложите себя · ничто не обязывает, пока рикма не подпишет',
    kindRikma: 'Рикма',
    openMissionsWord: (n) => ruPlural(n, 'открытая задача', 'открытые задачи', 'открытых задач'),
    partnersN: (n) => `${n} ${ruPlural(n, 'партнёр', 'партнёра', 'партнёров')}`,
    partnersWord: (n) => ruPlural(n, 'партнёр', 'партнёра', 'партнёров'),
    joinRikmaLead: 'Присоединяйтесь · ничто не обязывает, пока рикма не подпишет',
    rikmaLeadQuiet: 'Каждое решение в рикме принимается по согласию'
  },
  es: {
    brand: '1lev1',
    kindMaagad: 'Grupo de demanda',
    kindWish: 'Deseo · Conserjería',
    households: 'hogares',
    ofSigned: (min) => `de ${min} firmaron`,
    daysLeft: (n) => (n === 1 ? 'queda 1 día' : `quedan ${n} días`),
    lastDay: 'último día',
    until: (date) => `hasta el ${date}`,
    moreToGo: (n) => (n === 1 ? 'falta 1' : `faltan ${n}`),
    thresholdReached: 'Umbral alcanzado',
    activated: 'Activado',
    lookingForSupplier: 'Buscan proveedor - ¿puedes ofrecerlo?',
    signIndividually: 'Firma individual · solo ocurre si se alcanza el umbral',
    joinSoft: 'Unirse no compromete y es reversible - solo te comprometes al firmar una oferta',
    online: 'En línea / global',
    frequency: { weekly: 'Semanal', biweekly: 'Quincenal', monthly: 'Mensual' },
    per: { weekly: '/ semana', biweekly: '/ 2 semanas', monthly: '/ mes' },
    offersN: (n) => (n === 1 ? '1 oferta' : `${n} ofertas`),
    by: (name) => `de ${name}`,
    proposalsWord: (n) => (n === 1 ? 'oferta de ayuda' : 'ofertas de ayuda'),
    noProposals: 'Aún sin ofertas - sé la primera persona',
    tasksN: (n) => (n === 1 ? '1 tarea' : `${n} tareas`),
    resourcesN: (n) => (n === 1 ? '1 recurso' : `${n} recursos`),
    budget: 'Presupuesto',
    flexibleDate: 'Fecha flexible',
    canYouHelp: '¿Tienes algo que aportar? Ofrécelo sin compromiso',
    fulfilled: 'Cumplido',
    kindMission: 'Misión abierta',
    hoursWord: (n) => (n === 1 ? 'hora' : 'horas'),
    worth: (amount) => `vale ${amount} como parte de la rikma`,
    inRikma: (name) => `en la rikma ${name}`,
    applyLead: 'Ofrécete · nada compromete hasta que la rikma firme',
    kindRikma: 'Rikma',
    openMissionsWord: (n) => (n === 1 ? 'misión abierta' : 'misiones abiertas'),
    partnersN: (n) => (n === 1 ? '1 socio' : `${n} socios`),
    partnersWord: (n) => (n === 1 ? 'socio' : 'socios'),
    joinRikmaLead: 'Súmate · nada compromete hasta que la rikma firme',
    rikmaLeadQuiet: 'Cada decisión de la rikma se toma por consentimiento'
  },
  fr: {
    brand: '1lev1',
    kindMaagad: 'Groupe de demande',
    kindWish: 'Souhait · Conciergerie',
    households: 'foyers',
    ofSigned: (min) => `sur ${min} ont signé`,
    daysLeft: (n) => (n === 1 ? '1 jour restant' : `${n} jours restants`),
    lastDay: 'dernier jour',
    until: (date) => `jusqu’au ${date}`,
    moreToGo: (n) => (n === 1 ? 'encore 1' : `encore ${n}`),
    thresholdReached: 'Seuil atteint',
    activated: 'Activé',
    lookingForSupplier: 'À la recherche d’un fournisseur - pouvez-vous le fournir ?',
    signIndividually: 'Chacun signe pour soi · cela ne se fait que si assez de gens signent',
    joinSoft: 'Rejoindre n’engage à rien et se défait - vous ne vous engagez qu’en signant une offre',
    online: 'En ligne / partout',
    frequency: { weekly: 'Chaque semaine', biweekly: 'Toutes les 2 semaines', monthly: 'Chaque mois' },
    per: { weekly: '/ semaine', biweekly: '/ 2 semaines', monthly: '/ mois' },
    offersN: (n) => (n === 1 ? '1 offre' : `${n} offres`),
    by: (name) => `par ${name}`,
    proposalsWord: (n) => (n === 1 ? 'offre d’aide' : 'offres d’aide'),
    noProposals: 'Aucune offre pour l’instant - soyez le premier',
    tasksN: (n) => (n === 1 ? '1 tâche' : `${n} tâches`),
    resourcesN: (n) => (n === 1 ? '1 ressource' : `${n} ressources`),
    budget: 'Budget',
    flexibleDate: 'Date flexible',
    canYouHelp: 'Vous avez une pièce à apporter ? Proposez-la - sans engagement',
    fulfilled: 'Réalisé',
    kindMission: 'Mission ouverte',
    hoursWord: (n) => (n === 1 ? 'heure' : 'heures'),
    worth: (amount) => `d’une valeur de ${amount} en parts de la rikma`,
    inRikma: (name) => `dans la rikma ${name}`,
    applyLead: 'Proposez-vous · rien n’engage tant que la rikma n’a pas signé',
    kindRikma: 'Rikma',
    openMissionsWord: (n) => (n === 1 ? 'mission ouverte' : 'missions ouvertes'),
    partnersN: (n) => (n === 1 ? '1 partenaire' : `${n} partenaires`),
    partnersWord: (n) => (n === 1 ? 'partenaire' : 'partenaires'),
    joinRikmaLead: 'Rejoignez-la · rien n’engage tant que la rikma n’a pas signé',
    rikmaLeadQuiet: 'Chaque décision de la rikma se prend par consentement'
  },
  zh: {
    brand: '1lev1',
    kindMaagad: '需求池',
    kindWish: '心愿 · 礼宾服务',
    households: '户',
    ofSigned: (min) => `/ ${min} 已签署`,
    daysLeft: (n) => `还剩 ${n} 天`,
    lastDay: '最后一天',
    until: (date) => `截至 ${date}`,
    moreToGo: (n) => `还差 ${n} 户`,
    thresholdReached: '已达到门槛',
    activated: '已启动',
    lookingForSupplier: '正在寻找供应商 - 您能提供吗？',
    signIndividually: '各自签署 · 人数足够时才会成行',
    joinSoft: '加入不具约束力，可随时退出 - 只有签署报价时才算承诺',
    online: '线上 / 全球',
    frequency: { weekly: '每周', biweekly: '每两周', monthly: '每月' },
    per: { weekly: '/ 周', biweekly: '/ 两周', monthly: '/ 月' },
    offersN: (n) => `${n} 个报价`,
    by: (name) => `发起人：${name}`,
    proposalsWord: () => '份帮助提议',
    noProposals: '还没有提议 - 来做第一个吧',
    tasksN: (n) => `${n} 项任务`,
    resourcesN: (n) => `${n} 项资源`,
    budget: '预算',
    flexibleDate: '日期灵活',
    canYouHelp: '有一份力可以出？提出来吧 - 不附带任何义务',
    fulfilled: '已完成',
    kindMission: '开放任务',
    hoursWord: () => '小时',
    worth: (amount) => `价值 ${amount}，作为里克玛中的份额`,
    inRikma: (name) => `里克玛：${name}`,
    applyLead: '可以自荐 · 在里克玛签署之前不具约束力',
    kindRikma: '里克玛',
    openMissionsWord: () => '个开放任务',
    partnersN: (n) => `${n} 位伙伴`,
    partnersWord: () => '位伙伴',
    joinRikmaLead: '欢迎加入 · 在里克玛签署之前不具约束力',
    rikmaLeadQuiet: '里克玛的每项决定都经由共识达成'
  },
  hi: {
    brand: '1lev1',
    kindMaagad: 'माँग समूह',
    kindWish: 'इच्छा · कंसीयर्ज',
    households: 'परिवार',
    ofSigned: (min) => `/ ${min} ने हस्ताक्षर किए`,
    daysLeft: (n) => `${n} दिन बाक़ी`,
    lastDay: 'आख़िरी दिन',
    until: (date) => `${date} तक`,
    moreToGo: (n) => `${n} और चाहिए`,
    thresholdReached: 'सीमा पूरी हुई',
    activated: 'सक्रिय',
    lookingForSupplier: 'आपूर्तिकर्ता की तलाश है - क्या आप यह दे सकते हैं?',
    signIndividually: 'हर कोई अपने लिए हस्ताक्षर करता है · यह तभी होगा जब पर्याप्त लोग करें',
    joinSoft: 'जुड़ना बाध्यकारी नहीं है और वापस लिया जा सकता है - आप प्रतिबद्ध तभी होते हैं जब किसी प्रस्ताव पर हस्ताक्षर करते हैं',
    online: 'ऑनलाइन / वैश्विक',
    frequency: { weekly: 'साप्ताहिक', biweekly: 'हर 2 सप्ताह', monthly: 'मासिक' },
    per: { weekly: '/ सप्ताह', biweekly: '/ 2 सप्ताह', monthly: '/ महीना' },
    offersN: (n) => `${n} प्रस्ताव`,
    by: (name) => `${name} द्वारा`,
    proposalsWord: () => 'मदद के प्रस्ताव',
    noProposals: 'अभी कोई प्रस्ताव नहीं - पहले बनिए',
    tasksN: (n) => `${n} काम`,
    resourcesN: (n) => `${n} संसाधन`,
    budget: 'बजट',
    flexibleDate: 'लचीली तारीख़',
    canYouHelp: 'कुछ योगदान देना है? प्रस्ताव कीजिए - बिना किसी प्रतिबद्धता के',
    fulfilled: 'पूरा हुआ',
    kindMission: 'खुला मिशन',
    hoursWord: (n) => (n === 1 ? 'घंटा' : 'घंटे'),
    worth: (amount) => `रिक्मा में हिस्से के रूप में ${amount} का मूल्य`,
    inRikma: (name) => `रिक्मा ${name} में`,
    applyLead: 'ख़ुद को प्रस्तुत कीजिए · रिक्मा के हस्ताक्षर तक कुछ भी बाध्यकारी नहीं',
    kindRikma: 'रिक्मा',
    openMissionsWord: (n) => (n === 1 ? 'खुला मिशन' : 'खुले मिशन'),
    partnersN: (n) => `${n} साझेदार`,
    partnersWord: () => 'साझेदार',
    joinRikmaLead: 'जुड़िए · रिक्मा के हस्ताक्षर तक कुछ भी बाध्यकारी नहीं',
    rikmaLeadQuiet: 'रिक्मा का हर निर्णय सहमति से होता है'
  },
  ja: {
    brand: '1lev1',
    kindMaagad: '需要グループ',
    kindWish: '願い · コンシェルジュ',
    households: '世帯',
    ofSigned: (min) => `/ ${min}人が署名`,
    daysLeft: (n) => `あと${n}日`,
    lastDay: '最終日',
    until: (date) => `${date}まで`,
    moreToGo: (n) => `あと${n}件の署名`,
    thresholdReached: '必要な人数に届きました',
    activated: '始まりました',
    lookingForSupplier: '提供者を探しています。提供できますか？',
    signIndividually: '署名は一人ずつ · 十分な人が署名したときだけ実現します',
    joinSoft: '参加は気軽で、取り消せます。約束になるのは、提案に署名したときだけです',
    online: 'オンライン / 世界中',
    frequency: { weekly: '毎週', biweekly: '2週間ごと', monthly: '毎月' },
    per: { weekly: '/ 週', biweekly: '/ 2週間', monthly: '/ 月' },
    offersN: (n) => `提案${n}件`,
    by: (name) => `${name}さんから`,
    proposalsWord: () => '件の協力の提案',
    noProposals: '提案はまだありません。最初の1人になりましょう',
    tasksN: (n) => `ミッション${n}件`,
    resourcesN: (n) => `リソース${n}件`,
    budget: '予算',
    flexibleDate: '日付は相談可',
    canYouHelp: '出せるものがありますか？申し出てみましょう。義務はありません',
    fulfilled: '実現しました',
    kindMission: '募集中のミッション',
    hoursWord: () => '時間',
    worth: (amount) => `リクマの持ち分として${amount}の価値`,
    inRikma: (name) => `リクマ「${name}」`,
    applyLead: '応募する · リクマが署名するまで約束にはなりません',
    kindRikma: 'リクマ',
    openMissionsWord: () => '件の募集中のミッション',
    partnersN: (n) => `パートナー${n}人`,
    partnersWord: () => '人のパートナー',
    joinRikmaLead: '参加する · リクマが署名するまで約束にはなりません',
    rikmaLeadQuiet: 'リクマの決定は、すべて同意で決まります'
  }
};

export const labelsFor = (lang: OgLang): Labels => LABELS[lang];

const INTL_LOCALE: Record<OgLang, string> = {
  he: 'he-IL',
  en: 'en',
  ar: 'ar',
  ru: 'ru-RU',
  es: 'es-ES',
  fr: 'fr-FR',
  zh: 'zh-CN',
  hi: 'hi-IN',
  ja: 'ja-JP'
};

/** `19 Jun` / `19 ביוני` — the day a deadline falls on, in the reader's language. */
export function fmtDay(iso: string | null | undefined, lang: OgLang): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(INTL_LOCALE[lang], { day: 'numeric', month: 'short' }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

/**
 * `₪90` / `90 ₪` / `€12.50`, or `90 שקל` when the currency is a free-text
 * name rather than an ISO code. Never throws — a card must render.
 */
export function fmtPrice(
  amount: number | null | undefined,
  currency: string | null | undefined,
  lang: OgLang
): string {
  if (amount == null || !Number.isFinite(Number(amount))) return '';
  const n = Number(amount);
  const code = String(currency ?? '').trim();
  if (/^[A-Za-z]{3}$/.test(code)) {
    try {
      return new Intl.NumberFormat(INTL_LOCALE[lang], {
        style: 'currency',
        currency: code.toUpperCase(),
        maximumFractionDigits: Number.isInteger(n) ? 0 : 2
      }).format(n);
    } catch {
      /* unknown code: fall through to the plain form */
    }
  }
  const plain = new Intl.NumberFormat(INTL_LOCALE[lang], {
    maximumFractionDigits: Number.isInteger(n) ? 0 : 2
  }).format(n);
  return code ? `${plain} ${code}` : plain;
}
