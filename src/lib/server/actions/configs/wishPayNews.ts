/**
 * What moved between the people who pay for one wish together
 * (docs/inprogress/PLAN_GROUP_BUYERS.md): one notice, whose words follow `what`. The step
 * itself is already saved, and whom to tell was decided, by `$lib/server/wish/payers`.
 * Server only.
 */

import type { ActionConfig, LanguageStrings, NotificationTemplates } from '../types.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

export const PAY_NEWS = ['sign', 'signed', 'ready', 'left', 'without', 'closed', 'offer', 'offerIn', 'offerOut', 'held', 'agreed', 'countered'] as const;
/** The ones that wait for an answer of whoever reads them. */
const ASKS = new Set<PayNews>(['sign', 'offer', 'offerIn', 'offerOut', 'held']);
export type PayNews = (typeof PAY_NEWS)[number];

const title: Record<PayNews, LanguageStrings> = {
  sign: {
    he: 'הרכישה המשותפת השתנתה',
    en: 'The shared purchase changed',
    ar: 'تغيّر الشراء المشترك',
    ru: 'Совместная покупка изменилась',
    es: 'La compra compartida ha cambiado',
    fr: 'L’achat commun a changé',
    zh: '共同购买的内容有变化',
    hi: 'साझा खरीद बदल गई',
    ja: '共同購入の内容が変わりました'
  },
  signed: {
    he: 'חתימה חדשה על הרכישה המשותפת',
    en: 'A new signature on the shared purchase',
    ar: 'توقيع جديد على الشراء المشترك',
    ru: 'Новая подпись под совместной покупкой',
    es: 'Una firma nueva en la compra compartida',
    fr: 'Une nouvelle signature pour l’achat commun',
    zh: '共同购买有了新的签字',
    hi: 'साझा खरीद पर एक नया हस्ताक्षर',
    ja: '共同購入に新しい署名がありました'
  },
  ready: {
    he: 'כל המשלמים חתמו',
    en: 'Everyone who pays has signed',
    ar: 'وقّع كل من يدفعون',
    ru: 'Все, кто платит, подписались',
    es: 'Han firmado todas las personas que pagan',
    fr: 'Toutes les personnes qui paient ont signé',
    zh: '所有付款人都已签字',
    hi: 'भुगतान करने वाले सभी लोगों ने हस्ताक्षर कर दिए',
    ja: '支払う人の全員が署名しました'
  },
  left: {
    he: 'יש פחות משלמים ברכישה המשותפת',
    en: 'Someone left the shared purchase',
    ar: 'انسحب شخص من الشراء المشترك',
    ru: 'Кто-то вышел из совместной покупки',
    es: 'Alguien ha dejado la compra compartida',
    fr: 'Quelqu’un a quitté l’achat commun',
    zh: '有人退出了共同购买',
    hi: 'कोई साझा खरीद से हट गया',
    ja: '共同購入から抜けた人がいます'
  },
  without: {
    he: 'הרכישה המשותפת ממשיכה בלעדיך',
    en: 'The shared purchase goes on without you',
    ar: 'الشراء المشترك يستمر بدونكم',
    ru: 'Совместная покупка продолжается без вас',
    es: 'La compra compartida sigue sin ti',
    fr: 'L’achat commun continue sans vous',
    zh: '共同购买将在没有你的情况下继续',
    hi: 'साझा खरीद आपके बिना आगे बढ़ रही है',
    ja: '共同購入は、あなたを除いて進みます'
  },
  closed: {
    he: 'הרכישה המשותפת יצאה לדרך',
    en: 'The shared purchase is under way',
    ar: 'انطلق الشراء المشترك',
    ru: 'Совместная покупка началась',
    es: 'La compra compartida está en marcha',
    fr: 'L’achat commun est lancé',
    zh: '共同购买已启动',
    hi: 'साझा खरीद शुरू हो गई',
    ja: '共同購入が動き出しました'
  },
  offer: {
    he: 'ספק ממתין לתשובה שלכם',
    en: 'A supplier is waiting for your answer',
    ar: 'مورّد ينتظر ردّكم',
    ru: 'Поставщик ждёт вашего ответа',
    es: 'Un proveedor espera vuestra respuesta',
    fr: 'Un fournisseur attend votre réponse',
    zh: '有供应商在等你们答复',
    hi: 'एक आपूर्तिकर्ता आपके जवाब की प्रतीक्षा में है',
    ja: '提供者があなたの返事を待っています'
  },
  offerIn: {
    he: 'ספק ממתין לתשובה שלכם',
    en: 'A supplier is waiting for your answer',
    ar: 'مورّد ينتظر ردّكم',
    ru: 'Поставщик ждёт вашего ответа',
    es: 'Un proveedor espera vuestra respuesta',
    fr: 'Un fournisseur attend votre réponse',
    zh: '有供应商在等你们答复',
    hi: 'एक आपूर्तिकर्ता आपके जवाब की प्रतीक्षा में है',
    ja: '提供者があなたの返事を待っています'
  },
  offerOut: {
    he: 'ספק ממתין לתשובה שלכם',
    en: 'A supplier is waiting for your answer',
    ar: 'مورّد ينتظر ردّكم',
    ru: 'Поставщик ждёт вашего ответа',
    es: 'Un proveedor espera vuestra respuesta',
    fr: 'Un fournisseur attend votre réponse',
    zh: '有供应商在等你们答复',
    hi: 'एक आपूर्तिकर्ता आपके जवाब की प्रतीक्षा में है',
    ja: '提供者があなたの返事を待っています'
  },
  held: {
    he: 'תשובה לספק ממתינה לחתימה שלך',
    en: 'An answer to a supplier waits for your signature',
    ar: 'ردّ على مورّد ينتظر توقيعكم',
    ru: 'Ответ поставщику ждёт вашей подписи',
    es: 'Una respuesta a un proveedor espera tu firma',
    fr: 'Une réponse à un fournisseur attend votre signature',
    zh: '给供应商的答复在等你签字',
    hi: 'आपूर्तिकर्ता को दिया जवाब आपके हस्ताक्षर की प्रतीक्षा में है',
    ja: '提供者への返事が、あなたの署名を待っています'
  },
  agreed: {
    he: 'נסגר עם ספק ברכישה המשותפת',
    en: 'A supplier is agreed for the shared purchase',
    ar: 'تم الاتفاق مع مورّد في الشراء المشترك',
    ru: 'В совместной покупке договорились с поставщиком',
    es: 'Hay acuerdo con un proveedor en la compra compartida',
    fr: 'Un accord est conclu avec un fournisseur pour l’achat commun',
    zh: '共同购买已与一家供应商谈妥',
    hi: 'साझा खरीद में एक आपूर्तिकर्ता से बात पक्की हुई',
    ja: '共同購入の提供者が決まりました'
  },
  countered: {
    he: 'יצאה הצעה שלכם לספק',
    en: 'Your side sent a supplier an offer',
    ar: 'أرسل طرفكم عرضًا إلى مورّد',
    ru: 'Ваша сторона отправила предложение поставщику',
    es: 'Vuestra parte ha enviado una propuesta a un proveedor',
    fr: 'Votre côté a envoyé une proposition à un fournisseur',
    zh: '你们一方向供应商发出了提议',
    hi: 'आपके पक्ष ने आपूर्तिकर्ता को प्रस्ताव भेजा',
    ja: 'あなたの側から提供者に提案を送りました'
  }
};

const body: Record<PayNews, LanguageStrings> = {
  sign: {
    he: 'מה שקונים ב״{{title}}״ השתנה מאז שחתמתם. פונים לספקים רק אחרי שכל המשלמים חותמים על הגרסה החדשה.',
    en: 'What "{{title}}" buys changed since you signed. Suppliers are asked only after everyone who pays signs the new version.',
    ar: 'تغيّر ما يُشترى في "{{title}}" منذ توقيعكم. لا يُتوجَّه إلى المورّدين إلا بعد أن يوقّع كل من يدفعون على النسخة الجديدة.',
    ru: 'То, что покупают в «{{title}}», изменилось после вашей подписи. К поставщикам обратятся, только когда все, кто платит, подпишут новую версию.',
    es: 'Lo que se compra en «{{title}}» ha cambiado desde tu firma. Solo se contacta con proveedores cuando todas las personas que pagan firman la nueva versión.',
    fr: 'Ce qui est acheté dans « {{title}} » a changé depuis votre signature. Les fournisseurs ne sont contactés que lorsque toutes les personnes qui paient ont signé la nouvelle version.',
    zh: '你签字之后，“{{title}}”要买的内容有了变化。所有付款人签署新版本后，才会联系供应商。',
    hi: 'आपके हस्ताक्षर के बाद "{{title}}" में जो खरीदा जा रहा है वह बदल गया। भुगतान करने वाले सभी लोग नए संस्करण पर हस्ताक्षर करें, तभी आपूर्तिकर्ताओं से संपर्क होगा।',
    ja: 'あなたの署名のあと、「{{title}}」で購入する内容が変わりました。提供者に声をかけるのは、支払う人の全員が新しい版に署名したあとです。'
  },
  signed: {
    he: 'חתימה מ-{{who}} על ״{{title}}״.',
    en: '{{who}} signed "{{title}}".',
    ar: 'توقيع من {{who}} على "{{title}}".',
    ru: 'Подпись от {{who}}: «{{title}}».',
    es: '{{who}} ha firmado «{{title}}».',
    fr: '{{who}} a signé « {{title}} ».',
    zh: '{{who}}已签署“{{title}}”。',
    hi: '"{{title}}" पर {{who}} के हस्ताक्षर मिल गए।',
    ja: '{{who}}さんが「{{title}}」に署名しました。'
  },
  ready: {
    he: 'החתימות והסכומים ב״{{title}}״ מספיקים. אפשר לפנות לספקים.',
    en: 'The signatures and the amounts for "{{title}}" are enough. Suppliers can be asked now.',
    ar: 'التواقيع والمبالغ في "{{title}}" كافية. يمكن التوجّه إلى المورّدين.',
    ru: 'Подписей и сумм для «{{title}}» достаточно. Можно обращаться к поставщикам.',
    es: 'Las firmas y los importes de «{{title}}» son suficientes. Ya se puede contactar con proveedores.',
    fr: 'Les signatures et les montants pour « {{title}} » suffisent. Les fournisseurs peuvent être contactés.',
    zh: '“{{title}}”的签字和金额都已足够，可以联系供应商了。',
    hi: '"{{title}}" के हस्ताक्षर और राशियाँ पर्याप्त हैं। अब आपूर्तिकर्ताओं से संपर्क किया जा सकता है।',
    ja: '「{{title}}」の署名と金額がそろいました。提供者に声をかけられます。'
  },
  left: {
    he: 'מעכשיו {{who}} לא בין המשלמים על ״{{title}}״.',
    en: '{{who}} no longer pays for "{{title}}".',
    ar: '{{who}} لم يعد ضمن من يدفعون مقابل "{{title}}".',
    ru: 'Среди тех, кто платит за «{{title}}», больше нет {{who}}.',
    es: '{{who}} ya no participa en el pago de «{{title}}».',
    fr: '{{who}} ne participe plus au paiement de « {{title}} ».',
    zh: '{{who}}不再为“{{title}}”付款。',
    hi: '"{{title}}" के लिए भुगतान करने वालों में अब {{who}} नहीं हैं।',
    ja: '{{who}}さんは「{{title}}」の支払いから抜けました。'
  },
  without: {
    he: 'הגרסה האחרונה של ״{{title}}״ לא נחתמה על ידך, והשאר ממשיכים. אפשר להצטרף שוב בחתימה.',
    en: 'The latest version of "{{title}}" was not signed by you, and the others are going on. You can join again by signing.',
    ar: 'لم توقّعوا على النسخة الأخيرة من "{{title}}"، والآخرون يواصلون. يمكنكم الانضمام مجددًا بالتوقيع.',
    ru: 'Последняя версия «{{title}}» осталась без вашей подписи, и остальные продолжают. Можно вернуться, подписав её.',
    es: 'No has firmado la última versión de «{{title}}» y las demás personas siguen adelante. Puedes volver a unirte firmando.',
    fr: 'Vous n’avez pas signé la dernière version de « {{title}} », et les autres continuent. Vous pouvez revenir en signant.',
    zh: '你没有签署“{{title}}”的最新版本，其他人将继续。签字后可以重新加入。',
    hi: '"{{title}}" के नए संस्करण पर आपके हस्ताक्षर नहीं हुए और बाकी लोग आगे बढ़ रहे हैं। हस्ताक्षर करके फिर से जुड़ सकते हैं।',
    ja: '「{{title}}」の最新の版にあなたの署名がなく、ほかの人たちは先に進みます。署名すれば、もう一度参加できます。'
  },
  closed: {
    he: 'העסקה של ״{{title}}״ נפתחה. החלק שלכם בתשלום מופיע בה.',
    en: 'The deal for "{{title}}" is open. Your part of the payment is in it.',
    ar: 'فُتحت صفقة "{{title}}". حصتكم من الدفع تظهر فيها.',
    ru: 'Сделка по «{{title}}» открыта. В ней указана ваша часть оплаты.',
    es: 'El trato de «{{title}}» está abierto. Ahí aparece tu parte del pago.',
    fr: 'L’accord pour « {{title}} » est ouvert. Votre part du paiement y figure.',
    zh: '“{{title}}”的交易已开启，其中列出了你需要支付的部分。',
    hi: '"{{title}}" का सौदा खुल गया है। भुगतान में आपका हिस्सा उसमें दिखता है।',
    ja: '「{{title}}」の取引が開きました。あなたの支払い分も入っています。'
  },
  offer: {
    he: 'הוצע ל״{{title}}״: {{terms}}. אפשר לאשר או להציע גרסה אחרת. בלי תשובה שום דבר לא נסגר.',
    en: 'Offered for "{{title}}": {{terms}}. You can approve it or propose another version. Without an answer nothing is agreed.',
    ar: 'عُرض لـ"{{title}}": {{terms}}. يمكنكم الموافقة أو اقتراح نسخة أخرى. من دون ردّ لا يُتّفق على شيء.',
    ru: 'Предложение для «{{title}}»: {{terms}}. Его можно одобрить или предложить другой вариант. Без ответа ничего не согласовано.',
    es: 'Propuesta para «{{title}}»: {{terms}}. Puedes aprobarla o proponer otra versión. Sin respuesta no se acuerda nada.',
    fr: 'Proposé pour « {{title}} » : {{terms}}. Vous pouvez approuver ou proposer une autre version. Sans réponse, rien n’est conclu.',
    zh: '有人为“{{title}}”提出：{{terms}}。可以同意，也可以提出另一个版本。没有答复就什么都不会定下来。',
    hi: '"{{title}}" के लिए प्रस्ताव: {{terms}}। इसे मंज़ूर कर सकते हैं या दूसरा संस्करण सुझा सकते हैं। जवाब के बिना कुछ तय नहीं होता।',
    ja: '「{{title}}」への提案：{{terms}}。承認するか、別の案を出すことができます。返事がなければ、何も決まりません。'
  },
  offerIn: {
    he: 'הוצע ל״{{title}}״: {{terms}}. זה בתוך מה שחתמתם, ולכן בלי תשובה בזמן שנקבע למשאלה זה מאושר. אפשר גם לאשר עכשיו או להציע גרסה אחרת.',
    en: 'Offered for "{{title}}": {{terms}}. It is inside what you signed, so without an answer in the time set for the wish it is approved. You can also approve it now or propose another version.',
    ar: 'عُرض لـ"{{title}}": {{terms}}. هذا ضمن ما وقّعتم عليه، لذلك يُعتمد إن لم يصل ردّ خلال الوقت المحدد للأمنية. يمكنكم أيضًا الموافقة الآن أو اقتراح نسخة أخرى.',
    ru: 'Предложение для «{{title}}»: {{terms}}. Оно в пределах того, что вы подписали, поэтому без ответа в срок, заданный для желания, оно считается одобренным. Можно одобрить сейчас или предложить другой вариант.',
    es: 'Propuesta para «{{title}}»: {{terms}}. Está dentro de lo que firmaste, así que sin respuesta en el plazo del deseo queda aprobada. También puedes aprobarla ahora o proponer otra versión.',
    fr: 'Proposé pour « {{title}} » : {{terms}}. C’est dans la limite de ce que vous avez signé : sans réponse dans le délai du souhait, c’est approuvé. Vous pouvez aussi approuver maintenant ou proposer une autre version.',
    zh: '有人为“{{title}}”提出：{{terms}}。这在你签字的范围内，在心愿设定的时间内没有答复就视为同意。也可以现在同意，或提出另一个版本。',
    hi: '"{{title}}" के लिए प्रस्ताव: {{terms}}। यह उसी दायरे में है जिस पर आपने हस्ताक्षर किए, इसलिए इच्छा के तय समय में जवाब न मिले तो यह मंज़ूर माना जाएगा। अभी मंज़ूर भी कर सकते हैं या दूसरा संस्करण सुझा सकते हैं।',
    ja: '「{{title}}」への提案：{{terms}}。あなたが署名した範囲内なので、願いに決められた時間内に返事がなければ承認されます。いま承認することも、別の案を出すこともできます。'
  },
  offerOut: {
    he: 'הוצע ל״{{title}}״: {{terms}}. זה מחוץ למה שחתמתם, ולכן שום דבר לא נסגר בשתיקה. אפשר לאשר ולחתום על זה, או להציע גרסה אחרת.',
    en: 'Offered for "{{title}}": {{terms}}. It is outside what you signed, so silence agrees to nothing. You can approve and sign for it, or propose another version.',
    ar: 'عُرض لـ"{{title}}": {{terms}}. هذا خارج ما وقّعتم عليه، لذلك لا يُتّفق على شيء بالصمت. يمكنكم الموافقة والتوقيع عليه، أو اقتراح نسخة أخرى.',
    ru: 'Предложение для «{{title}}»: {{terms}}. Оно выходит за пределы подписанного, поэтому молчание ничего не согласует. Можно одобрить и подписать или предложить другой вариант.',
    es: 'Propuesta para «{{title}}»: {{terms}}. Queda fuera de lo que firmaste, así que el silencio no acuerda nada. Puedes aprobarla y firmarla, o proponer otra versión.',
    fr: 'Proposé pour « {{title}} » : {{terms}}. Cela dépasse ce que vous avez signé : le silence ne conclut rien. Vous pouvez approuver et signer, ou proposer une autre version.',
    zh: '有人为“{{title}}”提出：{{terms}}。这超出了你签字的范围，所以沉默不会敲定任何事。可以同意并签字，也可以提出另一个版本。',
    hi: '"{{title}}" के लिए प्रस्ताव: {{terms}}। यह आपके हस्ताक्षर के दायरे से बाहर है, इसलिए चुप्पी से कुछ तय नहीं होता। इसे मंज़ूर करके हस्ताक्षर कर सकते हैं या दूसरा संस्करण सुझा सकते हैं।',
    ja: '「{{title}}」への提案：{{terms}}。あなたが署名した範囲を超えているため、沈黙では何も決まりません。承認して署名するか、別の案を出すことができます。'
  },
  held: {
    he: 'ב״{{title}}״ רוצים לענות לספק: {{terms}}. זה מחוץ למה שנחתם, ולכן הספק עוד לא יודע. התשובה תצא רק אחרי חתימה שלך, ושתיקה אינה הסכמה.',
    en: 'In "{{title}}" there is an answer for a supplier: {{terms}}. It is outside what was signed, so the supplier does not know of it yet. It goes out only after you sign, and silence is not a yes.',
    ar: 'في "{{title}}" هناك ردّ على مورّد: {{terms}}. هذا خارج ما وُقّع عليه، ولذلك لا يعلم المورّد به بعد. لن يُرسل إلا بعد توقيعكم، والصمت ليس موافقة.',
    ru: 'В «{{title}}» есть ответ поставщику: {{terms}}. Он выходит за пределы подписанного, поэтому поставщик о нём ещё не знает. Ответ уйдёт только после вашей подписи, молчание согласием не считается.',
    es: 'En «{{title}}» hay una respuesta para un proveedor: {{terms}}. Queda fuera de lo firmado, así que el proveedor aún no la conoce. Solo se envía cuando firmes, y el silencio no es un sí.',
    fr: 'Dans « {{title}} », il y a une réponse pour un fournisseur : {{terms}}. Elle dépasse ce qui a été signé, le fournisseur ne la connaît donc pas encore. Elle ne part qu’après votre signature, et le silence ne vaut pas accord.',
    zh: '“{{title}}”有一个给供应商的答复：{{terms}}。它超出了已签字的范围，所以供应商还不知道。你签字之后才会发出，沉默不算同意。',
    hi: '"{{title}}" में आपूर्तिकर्ता के लिए एक जवाब है: {{terms}}। यह हस्ताक्षर किए गए दायरे से बाहर है, इसलिए आपूर्तिकर्ता को अभी इसका पता नहीं। यह आपके हस्ताक्षर के बाद ही भेजा जाएगा, और चुप्पी सहमति नहीं है।',
    ja: '「{{title}}」に、提供者への返事があります：{{terms}}。署名された範囲を超えているため、提供者はまだ知りません。送られるのはあなたが署名したあとだけで、沈黙は「はい」になりません。'
  },
  agreed: {
    he: 'ב״{{title}}״ הצד שלכם אישר: {{terms}}. זה בתוך מה שנחתם.',
    en: 'In "{{title}}" your side approved: {{terms}}. It is inside what was signed.',
    ar: 'في "{{title}}" وافق طرفكم على: {{terms}}. هذا ضمن ما وُقّع عليه.',
    ru: 'В «{{title}}» ваша сторона одобрила: {{terms}}. Это в пределах подписанного.',
    es: 'En «{{title}}» vuestra parte ha aprobado: {{terms}}. Está dentro de lo firmado.',
    fr: 'Dans « {{title}} », votre côté a approuvé : {{terms}}. C’est dans la limite de ce qui a été signé.',
    zh: '在“{{title}}”中，你们一方已同意：{{terms}}。这在已签字的范围内。',
    hi: '"{{title}}" में आपके पक्ष ने मंज़ूर किया: {{terms}}। यह हस्ताक्षर किए गए दायरे में है।',
    ja: '「{{title}}」で、あなたの側が承認しました：{{terms}}。署名された範囲内です。'
  },
  countered: {
    he: 'ב״{{title}}״ הצד שלכם הציע לספק: {{terms}}. עכשיו התור של הספק לענות.',
    en: 'In "{{title}}" your side proposed to the supplier: {{terms}}. It is now the supplier’s turn to answer.',
    ar: 'في "{{title}}" اقترح طرفكم على المورّد: {{terms}}. الآن دور المورّد في الردّ.',
    ru: 'В «{{title}}» ваша сторона предложила поставщику: {{terms}}. Теперь очередь поставщика отвечать.',
    es: 'En «{{title}}» vuestra parte ha propuesto al proveedor: {{terms}}. Ahora le toca responder al proveedor.',
    fr: 'Dans « {{title}} », votre côté a proposé au fournisseur : {{terms}}. C’est maintenant au fournisseur de répondre.',
    zh: '在“{{title}}”中，你们一方向供应商提出：{{terms}}。现在轮到供应商答复。',
    hi: '"{{title}}" में आपके पक्ष ने आपूर्तिकर्ता को सुझाया: {{terms}}। अब जवाब देने की बारी आपूर्तिकर्ता की है।',
    ja: '「{{title}}」で、あなたの側から提供者に提案しました：{{terms}}。次は提供者が返事をする番です。'
  }
};

const words = (what: PayNews): NotificationTemplates => ({ title: title[what], body: body[what] });

export const wishPayNewsConfig: ActionConfig = {
  key: 'wishPayNews',
  description: 'Tell the people who pay for a wish together, or its owner, what moved between them (server only)',
  graphqlOperation: async (params) => ({ userIds: params.userIds }),
  paramSchema: {
    userIds: { type: 'array', required: true, description: 'The accounts to tell' },
    what: { type: 'string', required: true, description: PAY_NEWS.join(' | ') },
    title: { type: 'string', required: true, description: 'What is bought' },
    who: { type: 'string', required: false, description: 'Whose step it was' },
    terms: { type: 'string', required: false, description: 'What was put before a supplier or by one: the row and its price' },
    path: { type: 'string', required: true, description: 'Where to see it' }
  },
  access: ['serviceAdmin'],
  authRules: [],
  updateStrategy: { type: 'none' },
  notification: {
    recipients: { type: 'specificUsers', config: { userIdsParam: 'userIds' } },
    templates: words('signed'),
    templatesFor: (p) => words(p.what as PayNews),
    intent: (p) => (ASKS.has(p.what as PayNews) ? 'consent' : 'personal'),
    metadata: { priority: 'normal', url: '{{path}}' }
  },
  realtime: { scopes: (p) => scopeList((p.userIds ?? []).map((id: string) => scope('user', id))) }
};
