// Self-contained copy for the Quorum landing page (en + he).
// Kept local (not in translations/) so the whole /quorum folder can be
// lifted into the thin standalone repo later with zero wiring.

export const demoOffers = {
  en: [
    { name: 'Weekly organic veggie box', unit: '$24 / week', min: 10, seed: 7 },
    { name: 'Minibus line to the city', unit: '$6 / seat', min: 12, seed: 8 },
    { name: 'Pottery workshop, 6 sessions', unit: '$95', min: 8, seed: 5 },
    { name: 'Neighborhood yoga teacher', unit: '$11 / class', min: 9, seed: 6 }
  ],
  he: [
    { name: 'סל ירקות אורגני שבועי', unit: '90₪ / שבוע', min: 10, seed: 7 },
    { name: 'קו מיניבוס לעיר', unit: '22₪ / מושב', min: 12, seed: 8 },
    { name: 'סדנת קדרות, 6 מפגשים', unit: '350₪', min: 8, seed: 5 },
    { name: 'מורת יוגה שכונתית', unit: '40₪ / שיעור', min: 9, seed: 6 }
  ],
  ar: [
    { name: 'صندوق خضار عضوي أسبوعي', unit: '90₪ / أسبوع', min: 10, seed: 7 },
    { name: 'خط حافلة صغيرة إلى المدينة', unit: '22₪ / مقعد', min: 12, seed: 8 },
    { name: 'ورشة فخّار، 6 لقاءات', unit: '350₪', min: 8, seed: 5 },
    { name: 'مُدرّسة يوغا للحيّ', unit: '40₪ / حصة', min: 9, seed: 6 }
  ],
  ru: [
    { name: 'Еженедельный ящик органических овощей', unit: '90₪ / неделя', min: 10, seed: 7 },
    { name: 'Маршрут микроавтобуса в город', unit: '22₪ / место', min: 12, seed: 8 },
    { name: 'Гончарная мастерская, 6 занятий', unit: '350₪', min: 8, seed: 5 },
    { name: 'Районный преподаватель йоги', unit: '40₪ / занятие', min: 9, seed: 6 }
  ],
  fr: [
    { name: 'Panier hebdomadaire de légumes bio', unit: '22 € / semaine', min: 10, seed: 7 },
    { name: 'Ligne de minibus vers la ville', unit: '6 € / place', min: 12, seed: 8 },
    { name: 'Atelier de poterie, 6 séances', unit: '90 €', min: 8, seed: 5 },
    { name: 'Professeure de yoga du quartier', unit: '10 € / cours', min: 9, seed: 6 }
  ],
  zh: [
    { name: '每周有机蔬菜箱', unit: '¥160 / 周', min: 10, seed: 7 },
    { name: '进城小巴线路', unit: '¥40 / 座', min: 12, seed: 8 },
    { name: '陶艺工作坊，6 节课', unit: '¥650', min: 8, seed: 5 },
    { name: '社区瑜伽老师', unit: '¥75 / 节', min: 9, seed: 6 }
  ],
  hi: [
    { name: 'साप्ताहिक जैविक सब्ज़ी बॉक्स', unit: '₹600 / सप्ताह', min: 10, seed: 7 },
    { name: 'शहर तक मिनीबस लाइन', unit: '₹150 / सीट', min: 12, seed: 8 },
    { name: 'मिट्टी के बर्तन की कार्यशाला, 6 सत्र', unit: '₹2,500', min: 8, seed: 5 },
    { name: 'मोहल्ले की योग शिक्षिका', unit: '₹300 / कक्षा', min: 9, seed: 6 }
  ],
  ja: [
    { name: '毎週の有機野菜ボックス', unit: '¥3,000 / 週', min: 10, seed: 7 },
    { name: '街へ行くミニバスの路線', unit: '¥800 / 席', min: 12, seed: 8 },
    { name: '陶芸ワークショップ、全6回', unit: '¥15,000', min: 8, seed: 5 },
    { name: '近所のヨガの先生', unit: '¥1,500 / 回', min: 9, seed: 6 }
  ]
};

export const copy = {
  en: {
    dir: 'ltr',
    metaTitle: 'Quorum - group buying, without the group chat',
    metaDesc:
      'Some things only exist when enough people want them. Quorum gathers the demand: you sign only for yourself, and it happens only when enough sign too.',
    eyebrow: 'QUORUM',
    byline: 'by 1💗1',
    h1a: 'Group buying,',
    h1b: 'without the group chat.',
    sub: 'A farm box, a minibus line, a workshop - some things only exist when enough people want them. Quorum gathers that demand. You sign only for yourself. It happens only when enough sign too.',
    ctaDemand: 'See live demand',
    ctaSupply: 'I have something to offer',
    signed: 'signed',
    daysLeft: 'days left',
    activated: 'Activated!',
    activatedSub: 'personal deals created - no committee required.',
    principlesTitle: 'We removed the group from group buying',
    principles: [
      {
        t: 'Zero group decisions',
        d: 'The supplier defines the offer. You pick your own options. Nothing - nothing - is put to a vote.'
      },
      {
        t: 'You sign only for yourself',
        d: 'One personal deal between you and the supplier. No shared wallet, no splitting bills with strangers.'
      },
      {
        t: 'All or nothing',
        d: 'Deals activate together, atomically, only when the threshold is met. Below it, nobody owes anything.'
      },
      {
        t: 'Quiet expiry',
        d: 'If it doesn’t ripen - nothing happens. No guilt, no fallout. The demand keeps gathering for next time.'
      }
    ],
    howTitle: 'How it works',
    how: [
      {
        t: 'Find your pool',
        d: 'People near you (or online) already want the same thing. Join with one tap - it’s interest, not commitment.'
      },
      {
        t: 'Sign the offer you like',
        d: 'A supplier posts a concrete offer: price, terms, minimum, deadline. Signing creates your own personal deal - pending.'
      },
      {
        t: 'Quorum reached → it’s on',
        d: 'The moment enough people sign, all deals activate at once. Everyone gets exactly what they signed for.'
      }
    ],
    wishTitle: 'Can’t find it? Wish it.',
    wishDesc:
      'Describe what you want in your own words. The concierge breaks it into real tasks and resources - live, as you type - finds matching people and makers nearby, and assembles them into one plan. And if others are wishing for the same thing, you become a pool.',
    wishCta: 'Open a wish',
    wishDemoLabel: 'A wish, as you type it',
    wishDemoText:
      '“A day off for my mom - a spa treatment, a good meal, a babysitter for the kids, and someone to drive her there…”',
    wishChips: ['🧸 Babysitter · 6h', '🚗 Ride there & back', '💆 Spa · 2h', '🍽 Dinner for two'],
    wishCoverage: 'matched from people nearby',
    wishOnePlan: 'One wish → four providers → one plan. You approve, they weave.',
    supTitle: 'Suppliers: open it only when it’s worth opening',
    supDesc:
      'Publish a threshold offer - “I’ll run it if 10 sign by Thursday.” Share the link with your audience. Quorum arrives? You start with a full house, everyone already signed. It doesn’t? It cost you nothing.',
    supCta: 'Publish a threshold offer',
    supNote: 'Free for suppliers. Your audience stays yours.',
    footA: 'Quorum is the front door of',
    footB: '1💗1 - a platform for partnerships that run on consent.',
    footCta: 'Explore the platform'
  },
  he: {
    dir: 'rtl',
    metaTitle: 'קוורום - קנייה קבוצתית, בלי הקבוצה',
    metaDesc:
      'יש דברים שקיימים רק כשמספיק אנשים רוצים אותם. קוורום מאגד את הביקוש: חותמים רק בשם עצמכם, וזה קורה רק אם נחתם מספיק.',
    eyebrow: 'קוורום',
    byline: 'מבית 1💗1',
    h1a: 'קנייה קבוצתית,',
    h1b: 'בלי הקבוצה.',
    sub: 'סל ירקות, קו הסעה, סדנה - יש דברים שקיימים רק כשמספיק אנשים רוצים אותם. קוורום מאגד את הביקוש הזה. חותמים רק בשם עצמכם, וזה יוצא לדרך רק כשמספיק חתמו גם.',
    ctaDemand: 'לביקוש החי',
    ctaSupply: 'יש לי מה להציע',
    signed: 'חתמו',
    daysLeft: 'ימים נותרו',
    activated: 'יצא לדרך!',
    activatedSub: 'עסקאות אישיות נוצרו - בלי ועד, בלי אסיפה.',
    principlesTitle: 'הוצאנו את הקבוצה מהקנייה הקבוצתית',
    principles: [
      {
        t: 'אפס החלטות משותפות',
        d: 'הספק מגדיר את ההצעה. אתם בוחרים אופציות אישיות. שום דבר - שום דבר - לא עולה להצבעה.'
      },
      {
        t: 'חותמים רק בשם עצמכם',
        d: 'עסקה אישית אחת בינכם לבין הספק. אין קופה משותפת, אין התחשבנות עם זרים.'
      },
      {
        t: 'הכל או כלום',
        d: 'העסקאות מופעלות יחד, אטומית, רק כשהסף הושג. מתחתיו - אף אחד לא חייב כלום.'
      },
      {
        t: 'פקיעה שקטה',
        d: 'לא הבשיל? לא קרה כלום. בלי אשמה, בלי דרמה. הביקוש ממשיך להצטבר לפעם הבאה.'
      }
    ],
    howTitle: 'איך זה עובד',
    how: [
      {
        t: 'מוצאים את המאגד שלכם',
        d: 'אנשים לידכם (או אונליין) כבר רוצים את אותו הדבר. מצטרפים בלחיצה - זה עניין, לא התחייבות.'
      },
      {
        t: 'חותמים על ההצעה שמתאימה',
        d: 'ספק מפרסם הצעה קונקרטית: מחיר, תנאים, מינימום, דדליין. חתימה יוצרת עסקה אישית שלכם - ממתינה.'
      },
      {
        t: 'הסף הושג ← יוצאים לדרך',
        d: 'ברגע שמספיק חתמו, כל העסקאות מופעלות בבת אחת. כל אחד מקבל בדיוק את מה שהוא חתם עליו.'
      }
    ],
    wishTitle: 'לא מצאתם? תבקשו.',
    wishDesc:
      'תארו מה אתם רוצים במילים שלכם. הקונסיירז׳ מפרק את זה למשימות ומשאבים אמיתיים - חי, תוך כדי כתיבה - מאתר אנשים ויוצרים מתאימים בסביבה, ומרכיב מהם תכנית אחת. ואם עוד אנשים מבקשים את אותו הדבר - נהייתם מאגד.',
    wishCta: 'לפתוח משאלה',
    wishDemoLabel: 'משאלה, תוך כדי כתיבה',
    wishDemoText:
      '"יום חופש לאמא שלי - טיפול ספא, ארוחה טובה, בייביסיטר לילדים, ומישהו שיסיע אותה…"',
    wishChips: ['🧸 בייביסיטר · 6ש׳', '🚗 הסעה הלוך-חזור', '💆 ספא · 2ש׳', '🍽 ארוחה זוגית'],
    wishCoverage: 'הותאמו מאנשים בסביבה',
    wishOnePlan: 'משאלה אחת ← ארבעה ספקים ← תכנית אחת. אתם מאשרים, הם רוקמים.',
    supTitle: 'ספקים: תפתחו את זה רק כשמשתלם לפתוח',
    supDesc:
      'פרסמו הצעת-סף - "אני פותח אם 10 יחתמו עד חמישי". שתפו את הלינק עם הקהל שלכם. הגיע קוורום? אתם מתחילים עם אולם מלא, כולם כבר חתומים. לא הגיע? לא עלה לכם כלום.',
    supCta: 'לפרסם הצעת-סף',
    supNote: 'חינם לספקים. הקהל שלכם נשאר שלכם.',
    footA: 'קוורום הוא דלת הכניסה של',
    footB: '1💗1 - פלטפורמה לשותפויות שפועלות בהסכמה.',
    footCta: 'להכיר את הפלטפורמה'
  },
  ar: {
    dir: 'rtl',
    metaTitle: 'كوورَم - شراء جماعي، بدون المجموعة',
    metaDesc:
      'بعض الأشياء لا توجد إلا عندما يريدها عدد كافٍ من الناس. كوورَم يجمع الطلب: توقّع باسمك أنت فقط، ويتحقّق الأمر فقط عندما يوقّع عدد كافٍ أيضاً.',
    eyebrow: 'كوورَم',
    byline: 'من 1💗1',
    h1a: 'شراء جماعي،',
    h1b: 'بدون المجموعة.',
    sub: 'صندوق مزرعة، خط حافلة صغيرة، ورشة - بعض الأشياء لا توجد إلا عندما يريدها عدد كافٍ من الناس. كوورَم يجمع هذا الطلب. توقّع باسمك أنت فقط، ويخرج إلى النور فقط عندما يوقّع عدد كافٍ أيضاً.',
    ctaDemand: 'شاهد الطلب الحيّ',
    ctaSupply: 'لديّ ما أقدّمه',
    signed: 'وقّعوا',
    daysLeft: 'أيام متبقية',
    activated: 'انطلق!',
    activatedSub: 'صفقات شخصية أُنشئت - بلا لجنة ولا اجتماع.',
    principlesTitle: 'أخرجنا المجموعة من الشراء الجماعي',
    principles: [
      {
        t: 'صفر قرارات مشتركة',
        d: 'المورّد يحدّد العرض. أنت تختار خياراتك الشخصية. لا شيء - لا شيء - يُطرح للتصويت.'
      },
      {
        t: 'توقّع باسمك أنت فقط',
        d: 'صفقة شخصية واحدة بينك وبين المورّد. لا صندوق مشترك، ولا تقاسم فواتير مع غرباء.'
      },
      {
        t: 'الكل أو لا شيء',
        d: 'تُفعَّل الصفقات معاً، دفعة واحدة، فقط عند بلوغ الحدّ الأدنى. دونه - لا أحد مدين بشيء.'
      },
      {
        t: 'انتهاء هادئ',
        d: 'لم ينضج؟ لم يحدث شيء. بلا ذنب ولا دراما. يبقى الطلب يتجمّع للمرة القادمة.'
      }
    ],
    howTitle: 'كيف يعمل',
    how: [
      {
        t: 'اعثر على مجمّعك',
        d: 'أناس قربك (أو عبر الإنترنت) يريدون الشيء نفسه بالفعل. انضمّ بنقرة واحدة - إنه اهتمام، لا التزام.'
      },
      {
        t: 'وقّع على العرض الذي يناسبك',
        d: 'يَنشر مورّد عرضاً ملموساً: سعر، شروط، حدّ أدنى، موعد نهائي. التوقيع يُنشئ صفقتك الشخصية - قيد الانتظار.'
      },
      {
        t: 'بلغ الحدّ ← انطلقنا',
        d: 'لحظة توقيع عدد كافٍ، تُفعَّل كل الصفقات دفعة واحدة. كلٌّ يحصل تماماً على ما وقّع عليه.'
      }
    ],
    wishTitle: 'لم تجده؟ تمنّاه.',
    wishDesc:
      'صِف ما تريده بكلماتك. الكونسيرج يفكّكه إلى مهام وموارد حقيقية - حيّاً، أثناء كتابتك - يعثر على أناس وصنّاع مناسبين قربك، ويجمعهم في خطة واحدة. وإن تمنّى آخرون الشيء نفسه - صرتم مجمّعاً.',
    wishCta: 'افتح أمنية',
    wishDemoLabel: 'أمنية، أثناء كتابتها',
    wishDemoText:
      '«يوم إجازة لأمي - جلسة سبا، وجبة طيّبة، جليسة أطفال، ومن يوصلها إلى هناك…»',
    wishChips: ['🧸 جليسة أطفال · 6س', '🚗 توصيل ذهاباً وإياباً', '💆 سبا · ساعتان', '🍽 عشاء لشخصين'],
    wishCoverage: 'مطابَقة من أناس قربك',
    wishOnePlan: 'أمنية واحدة ← أربعة مزوّدين ← خطة واحدة. أنت تصادق، وهم ينسجون.',
    supTitle: 'المورّدون: افتحوه فقط حين يستحقّ الفتح',
    supDesc:
      'انشر عرض-عتبة - «أشغّله إذا وقّع 10 حتى الخميس». شارك الرابط مع جمهورك. حضر الكوورَم؟ تبدأ بقاعة ممتلئة، الجميع وقّعوا بالفعل. لم يحضر؟ لم يكلّفك شيئاً.',
    supCta: 'انشر عرض-عتبة',
    supNote: 'مجّاني للمورّدين. جمهورك يبقى لك.',
    footA: 'كوورَم هو باب الدخول إلى',
    footB: '1💗1 - منصّة لشراكات تعمل بالتراضي.',
    footCta: 'تعرّف على المنصّة'
  },
  ru: {
    dir: 'ltr',
    metaTitle: 'Кворум - групповая покупка, без группового чата',
    metaDesc:
      'Некоторые вещи существуют, только когда их хочет достаточно людей. Кворум собирает спрос: вы подписываетесь только за себя, и это происходит, только когда подпишется достаточно других.',
    eyebrow: 'КВОРУМ',
    byline: 'от 1💗1',
    h1a: 'Групповая покупка,',
    h1b: 'без группового чата.',
    sub: 'Ящик с фермы, маршрут микроавтобуса, мастер-класс - некоторые вещи существуют, только когда их хочет достаточно людей. Кворум собирает этот спрос. Вы подписываетесь только за себя. И это происходит, только когда подпишется достаточно других.',
    ctaDemand: 'Смотреть живой спрос',
    ctaSupply: 'Мне есть что предложить',
    signed: 'подписались',
    daysLeft: 'дней осталось',
    activated: 'Запущено!',
    activatedSub: 'личные сделки созданы - без комитета.',
    principlesTitle: 'Мы убрали группу из групповой покупки',
    principles: [
      {
        t: 'Ноль групповых решений',
        d: 'Поставщик определяет предложение. Вы выбираете свои опции. Ничто - ничто - не выносится на голосование.'
      },
      {
        t: 'Вы подписываетесь только за себя',
        d: 'Одна личная сделка между вами и поставщиком. Ни общего кошелька, ни дележа счетов с незнакомцами.'
      },
      {
        t: 'Всё или ничего',
        d: 'Сделки активируются вместе, разом, только когда достигнут порог. Ниже него - никто ничего не должен.'
      },
      {
        t: 'Тихое истечение',
        d: 'Не созрело - ничего не произошло. Без вины, без последствий. Спрос продолжает копиться к следующему разу.'
      }
    ],
    howTitle: 'Как это работает',
    how: [
      {
        t: 'Найдите свой пул',
        d: 'Люди рядом с вами (или онлайн) уже хотят того же самого. Присоединяйтесь в одно касание - это интерес, а не обязательство.'
      },
      {
        t: 'Подпишите понравившееся предложение',
        d: 'Поставщик публикует конкретное предложение: цена, условия, минимум, срок. Подпись создаёт вашу личную сделку - в ожидании.'
      },
      {
        t: 'Кворум набран → всё запускается',
        d: 'Как только подпишется достаточно людей, все сделки активируются разом. Каждый получает ровно то, за что подписался.'
      }
    ],
    wishTitle: 'Не нашли? Пожелайте.',
    wishDesc:
      'Опишите, что вы хотите, своими словами. Консьерж раскладывает это на реальные задачи и ресурсы - вживую, пока вы печатаете - находит подходящих людей и мастеров рядом и собирает их в один план. А если того же желают другие - вы становитесь пулом.',
    wishCta: 'Открыть желание',
    wishDemoLabel: 'Желание, пока вы его печатаете',
    wishDemoText:
      '«Выходной для моей мамы - процедура в спа, хороший обед, няня для детей и кто-то, кто её отвезёт…»',
    wishChips: ['🧸 Няня · 6ч', '🚗 Дорога туда и обратно', '💆 Спа · 2ч', '🍽 Ужин на двоих'],
    wishCoverage: 'подобрано из людей поблизости',
    wishOnePlan: 'Одно желание → четыре исполнителя → один план. Вы одобряете, они сплетают.',
    supTitle: 'Поставщикам: открывайте, только когда это того стоит',
    supDesc:
      'Опубликуйте пороговое предложение - «Запущу, если 10 подпишутся до четверга». Поделитесь ссылкой со своей аудиторией. Кворум набран? Вы стартуете с полным залом, все уже подписаны. Нет? Это ничего вам не стоило.',
    supCta: 'Опубликовать пороговое предложение',
    supNote: 'Бесплатно для поставщиков. Ваша аудитория остаётся вашей.',
    footA: 'Кворум - это парадная дверь',
    footB: '1💗1 - платформы для партнёрств, работающих на согласии.',
    footCta: 'Исследовать платформу'
  },
  fr: {
    dir: 'ltr',
    metaTitle: 'Quorum - l’achat groupé, sans le groupe de discussion',
    metaDesc:
      'Certaines choses n’existent que si assez de gens les veulent. Quorum rassemble la demande : vous ne signez que pour vous-même, et cela se fait seulement si assez de gens signent aussi.',
    eyebrow: 'QUORUM',
    byline: 'par 1💗1',
    h1a: 'L’achat groupé,',
    h1b: 'sans le groupe de discussion.',
    sub: 'Un panier de la ferme, une ligne de minibus, un atelier - certaines choses n’existent que si assez de gens les veulent. Quorum rassemble cette demande. Vous ne signez que pour vous-même. Cela se fait seulement si assez de gens signent aussi.',
    ctaDemand: 'Voir la demande en direct',
    ctaSupply: 'J’ai quelque chose à proposer',
    signed: 'signé',
    daysLeft: 'jours restants',
    activated: 'Activé !',
    activatedSub: 'accords personnels créés - sans aucun comité.',
    principlesTitle: 'Nous avons retiré le groupe de l’achat groupé',
    principles: [
      {
        t: 'Zéro décision collective',
        d: 'Le fournisseur définit l’offre. Vous choisissez vos propres options. Rien - absolument rien - n’est soumis au vote.'
      },
      {
        t: 'Vous ne signez que pour vous-même',
        d: 'Un accord personnel entre vous et le fournisseur. Pas de cagnotte commune, pas d’addition à partager avec des inconnus.'
      },
      {
        t: 'Tout ou rien',
        d: 'Les accords s’activent ensemble, d’un seul coup, uniquement quand le seuil est atteint. En dessous, personne ne doit rien.'
      },
      {
        t: 'Une expiration en silence',
        d: 'Si ça ne mûrit pas - il ne se passe rien. Pas de culpabilité, pas de retombées. La demande continue de s’accumuler pour la prochaine fois.'
      }
    ],
    howTitle: 'Comment ça marche',
    how: [
      {
        t: 'Trouvez votre groupe de demande',
        d: 'Des gens près de chez vous (ou en ligne) veulent déjà la même chose. Rejoignez-les d’un geste - c’est un intérêt, pas un engagement.'
      },
      {
        t: 'Signez l’offre qui vous plaît',
        d: 'Un fournisseur publie une offre concrète : prix, conditions, minimum, échéance. Signer crée votre propre accord personnel - en attente.'
      },
      {
        t: 'Quorum atteint → c’est parti',
        d: 'Dès que suffisamment de personnes signent, tous les accords s’activent en même temps. Chacun reçoit exactement ce qu’il a signé.'
      }
    ],
    wishTitle: 'Vous ne trouvez pas ? Formulez un souhait.',
    wishDesc:
      'Décrivez ce que vous voulez avec vos propres mots. La conciergerie le découpe en vraies tâches et ressources - en direct, pendant que vous écrivez -, trouve des personnes et des artisans proches qui correspondent, et les assemble en un seul plan. Et si d’autres souhaitent la même chose, vous formez un groupe de demande.',
    wishCta: 'Formuler un souhait',
    wishDemoLabel: 'Un souhait, pendant que vous l’écrivez',
    wishDemoText:
      '« Une journée de repos pour ma mère - un soin au spa, un bon repas, une baby-sitter pour les enfants, et quelqu’un pour l’y conduire… »',
    wishChips: ['🧸 Baby-sitter · 6 h', '🚗 Trajet aller-retour', '💆 Spa · 2 h', '🍽 Dîner pour deux'],
    wishCoverage: 'trouvés parmi les gens à proximité',
    wishOnePlan: 'Un souhait → quatre prestataires → un plan. Vous approuvez, ils tissent.',
    supTitle: 'Fournisseurs : n’ouvrez que lorsque ça vaut la peine',
    supDesc:
      'Publiez une offre à seuil - « Je le lance si 10 personnes signent d’ici jeudi. » Partagez le lien avec votre public. Le quorum est atteint ? Vous démarrez à guichets fermés, tout le monde a déjà signé. Il ne l’est pas ? Cela ne vous a rien coûté.',
    supCta: 'Publier une offre à seuil',
    supNote: 'Gratuit pour les fournisseurs. Votre public reste le vôtre.',
    footA: 'Quorum est la porte d’entrée de',
    footB: '1💗1 - une plateforme pour les partenariats fondés sur le consentement.',
    footCta: 'Découvrir la plateforme'
  },
  zh: {
    dir: 'ltr',
    metaTitle: 'Quorum - 团购，不用拉群',
    metaDesc:
      '有些东西，只有足够多的人想要时才会出现。Quorum 把需求汇聚起来：您只为自己签署，只有足够多的人也签署时才会成行。',
    eyebrow: 'QUORUM',
    byline: '出品：1💗1',
    h1a: '团购，',
    h1b: '不用拉群。',
    sub: '农场蔬菜箱、一条小巴线路、一场工作坊 - 有些东西只有足够多的人想要时才会出现。Quorum 把这些需求汇聚起来。您只为自己签署。只有足够多的人也签署时才会成行。',
    ctaDemand: '查看实时需求',
    ctaSupply: '我有东西可以提供',
    signed: '已签署',
    daysLeft: '天后截止',
    activated: '已启动！',
    activatedSub: '份个人交易已生成 - 无需任何委员会。',
    principlesTitle: '我们把"团"从团购里拿掉了',
    principles: [
      {
        t: '零集体决策',
        d: '供应商定义报价，您挑选自己的选项。没有任何事 - 任何事 - 需要投票。'
      },
      {
        t: '您只为自己签署',
        d: '您与供应商之间的一份个人交易。没有共同钱包，不用和陌生人分摊账单。'
      },
      {
        t: '全有或全无',
        d: '只有达到门槛时，所有交易才会一起、同时启动。未达门槛，谁也不欠任何东西。'
      },
      {
        t: '安静地过期',
        d: '如果没有成熟 - 什么也不会发生。没有愧疚，没有后果。需求会继续积累，等待下一次。'
      }
    ],
    howTitle: '如何运作',
    how: [
      {
        t: '找到您的需求池',
        d: '您附近（或线上）已经有人想要同样的东西。一键加入 - 这只是意向，不是承诺。'
      },
      {
        t: '签署您喜欢的报价',
        d: '供应商发布具体报价：价格、条款、最低人数、截止日期。签署后会生成您自己的个人交易 - 待生效。'
      },
      {
        t: '达到人数 → 成行',
        d: '签署人数一够，所有交易同时启动。每个人得到的正是自己签署的内容。'
      }
    ],
    wishTitle: '找不到？许个愿。',
    wishDesc:
      '用您自己的话描述想要什么。礼宾服务会把它拆成真实的任务和资源 - 在您输入时实时进行 - 找到附近匹配的人和手艺人，并把他们组合成一个计划。如果其他人也许下了同样的心愿，你们就成了一个需求池。',
    wishCta: '许一个心愿',
    wishDemoLabel: '一个心愿，正在输入中',
    wishDemoText:
      '"给我妈妈放一天假 - 做个水疗、吃顿好饭、请个保姆照看孩子，再找个人开车送她去……"',
    wishChips: ['🧸 保姆 · 6 小时', '🚗 往返接送', '💆 水疗 · 2 小时', '🍽 双人晚餐'],
    wishCoverage: '已从附近的人中匹配',
    wishOnePlan: '一个心愿 → 四位提供者 → 一个计划。您来批准，他们来编织。',
    supTitle: '供应商：值得开的时候才开',
    supDesc:
      '发布一个门槛报价 -"周四前有 10 人签署我就开。"把链接分享给您的受众。人数够了？您一开场就满员，每个人都已签署。人数不够？您没有任何损失。',
    supCta: '发布门槛报价',
    supNote: '对供应商免费。您的受众始终属于您。',
    footA: 'Quorum 是这个平台的前门：',
    footB: '1💗1 - 一个以同意来运作合伙关系的平台。',
    footCta: '探索平台'
  },
  hi: {
    dir: 'ltr',
    metaTitle: 'Quorum - सामूहिक ख़रीद, ग्रुप चैट के बिना',
    metaDesc:
      'कुछ चीज़ें तभी बनती हैं जब पर्याप्त लोग उन्हें चाहते हैं। Quorum माँग को इकट्ठा करता है: आप केवल अपने लिए हस्ताक्षर करते हैं, और यह तभी होता है जब पर्याप्त लोग भी हस्ताक्षर करें।',
    eyebrow: 'QUORUM',
    byline: '1💗1 की ओर से',
    h1a: 'सामूहिक ख़रीद,',
    h1b: 'ग्रुप चैट के बिना।',
    sub: 'खेत की सब्ज़ियों का बॉक्स, एक मिनीबस लाइन, एक कार्यशाला - कुछ चीज़ें तभी बनती हैं जब पर्याप्त लोग उन्हें चाहते हैं। Quorum वह माँग इकट्ठा करता है। आप केवल अपने लिए हस्ताक्षर करते हैं। यह तभी होता है जब पर्याप्त लोग भी हस्ताक्षर करें।',
    ctaDemand: 'लाइव माँग देखें',
    ctaSupply: 'मेरे पास देने के लिए कुछ है',
    signed: 'हस्ताक्षर हुए',
    daysLeft: 'दिन बाकी',
    activated: 'सक्रिय हो गया!',
    activatedSub: 'निजी सौदे बन गए - किसी समिति की ज़रूरत नहीं।',
    principlesTitle: 'हमने सामूहिक ख़रीद से समूह को हटा दिया',
    principles: [
      {
        t: 'शून्य सामूहिक निर्णय',
        d: 'आपूर्तिकर्ता पेशकश तय करता है। आप अपने विकल्प ख़ुद चुनते हैं। कुछ भी - सचमुच कुछ भी - मतदान के लिए नहीं रखा जाता।'
      },
      {
        t: 'आप केवल अपने लिए हस्ताक्षर करते हैं',
        d: 'आपके और आपूर्तिकर्ता के बीच एक निजी सौदा। कोई साझा बटुआ नहीं, अजनबियों के साथ बिल बाँटना नहीं।'
      },
      {
        t: 'सब या कुछ नहीं',
        d: 'सौदे एक साथ, एक ही पल में सक्रिय होते हैं, और केवल तब जब सीमा पूरी हो जाए। उससे कम पर किसी पर कुछ बकाया नहीं।'
      },
      {
        t: 'चुपचाप समाप्ति',
        d: 'अगर बात पकती नहीं - तो कुछ नहीं होता। न अपराधबोध, न कोई नुक़सान। माँग अगली बार के लिए इकट्ठा होती रहती है।'
      }
    ],
    howTitle: 'यह कैसे काम करता है',
    how: [
      {
        t: 'अपना माँग समूह खोजिए',
        d: 'आपके आस-पास (या ऑनलाइन) लोग पहले से वही चीज़ चाहते हैं। एक टैप में जुड़िए - यह रुचि है, प्रतिबद्धता नहीं।'
      },
      {
        t: 'जो पेशकश पसंद हो, उस पर हस्ताक्षर कीजिए',
        d: 'आपूर्तिकर्ता एक ठोस पेशकश रखता है: क़ीमत, शर्तें, न्यूनतम संख्या, समय-सीमा। हस्ताक्षर करने से आपका अपना निजी सौदा बनता है - लंबित।'
      },
      {
        t: 'कोरम पूरा → काम शुरू',
        d: 'जैसे ही पर्याप्त लोग हस्ताक्षर करते हैं, सभी सौदे एक साथ सक्रिय हो जाते हैं। हर किसी को ठीक वही मिलता है जिस पर उसने हस्ताक्षर किए।'
      }
    ],
    wishTitle: 'नहीं मिल रहा? इच्छा कीजिए।',
    wishDesc:
      'अपने शब्दों में बताइए कि आप क्या चाहते हैं। कंसीयर्ज उसे असली कामों और संसाधनों में बाँट देता है - आपके लिखते-लिखते, लाइव - आस-पास के मेल खाते लोगों और कारीगरों को ढूँढता है, और उन्हें एक योजना में जोड़ देता है। और अगर दूसरे भी वही इच्छा कर रहे हैं, तो आप एक माँग समूह बन जाते हैं।',
    wishCta: 'इच्छा दर्ज कीजिए',
    wishDemoLabel: 'एक इच्छा, जैसे आप उसे लिखते हैं',
    wishDemoText:
      '“मेरी माँ के लिए एक छुट्टी का दिन - एक स्पा ट्रीटमेंट, एक अच्छा खाना, बच्चों के लिए एक बेबीसिटर, और कोई जो उन्हें वहाँ तक ले जाए…”',
    wishChips: ['🧸 बेबीसिटर · 6 घंटे', '🚗 आने-जाने की सवारी', '💆 स्पा · 2 घंटे', '🍽 दो लोगों का डिनर'],
    wishCoverage: 'आस-पास के लोगों से मिलान हुआ',
    wishOnePlan: 'एक इच्छा → चार प्रदाता → एक योजना। आप स्वीकृत करते हैं, वे मिलकर बुनते हैं।',
    supTitle: 'आपूर्तिकर्ता: तभी शुरू कीजिए जब शुरू करना फ़ायदेमंद हो',
    supDesc:
      'एक सीमा वाली पेशकश प्रकाशित कीजिए - “गुरुवार तक 10 लोग हस्ताक्षर करें तो मैं इसे चलाऊँगा।” लिंक अपने दर्शकों के साथ साझा कीजिए। कोरम पूरा हुआ? आप भरे हुए घर के साथ शुरुआत करते हैं, सबने पहले ही हस्ताक्षर कर दिए हैं। नहीं हुआ? आपका कुछ ख़र्च नहीं हुआ।',
    supCta: 'सीमा वाली पेशकश प्रकाशित कीजिए',
    supNote: 'आपूर्तिकर्ताओं के लिए मुफ़्त। आपके दर्शक आपके ही रहते हैं।',
    footA: 'Quorum इसका मुख्य द्वार है:',
    footB: '1💗1 - सहमति पर चलने वाली साझेदारियों का एक मंच।',
    footCta: 'मंच देखिए'
  },
  ja: {
    dir: 'ltr',
    metaTitle: 'Quorum - グループチャットのいらない共同購入',
    metaDesc:
      '望む人が十分に集まったときだけ実現するものがあります。Quorumはその需要を集めます。署名するのは自分の分だけで、実現するのは十分な人が署名したときだけです。',
    eyebrow: 'QUORUM',
    byline: '1💗1から',
    h1a: '共同購入を、',
    h1b: 'グループチャットなしで。',
    sub: '農園の野菜ボックス、ミニバスの路線、ワークショップ。望む人が十分に集まったときだけ実現するものがあります。Quorumはその需要を集めます。署名するのは自分の分だけ。実現するのは、十分な人が署名したときだけです。',
    ctaDemand: 'いまの需要を見る',
    ctaSupply: '提供できるものがあります',
    signed: '人が署名',
    daysLeft: '日で締め切り',
    activated: '始まりました！',
    activatedSub: '個人の取引ができました。委員会はいりません。',
    principlesTitle: '共同購入から、グループをなくしました',
    principles: [
      {
        t: 'グループの決定はゼロ',
        d: '提案の内容を決めるのは提供者です。選択肢はご自分で選びます。投票にかけられるものは、本当に何ひとつありません。'
      },
      {
        t: '署名するのは自分の分だけ',
        d: '提供者とのあいだの、1つの個人の取引です。共同の財布も、知らない人との割り勘もありません。'
      },
      {
        t: '全員か、ゼロか',
        d: '必要な人数に届いたときだけ、すべての取引が同時に始まります。届かなければ、誰にも支払いの義務はありません。'
      },
      {
        t: '静かな期限切れ',
        d: '実らなければ、何も起こりません。気まずさも、後始末もありません。需要は次の機会のために集まり続けます。'
      }
    ],
    howTitle: 'しくみ',
    how: [
      {
        t: '需要グループを見つける',
        d: '近くの人（またはオンラインの人）が、もう同じものを望んでいます。ワンタップで参加できます。約束ではなく、関心のしるしです。'
      },
      {
        t: '気に入った提案に署名する',
        d: '提供者が具体的な提案を公開します：価格、条件、最低人数、期限。署名すると、あなた個人の取引が待機中の状態でできます。'
      },
      {
        t: '必要な人数に届けば、決まり',
        d: '十分な人が署名した瞬間に、すべての取引が同時に始まります。受け取るのは、署名したとおりのものです。'
      }
    ],
    wishTitle: '見つかりませんか？願いにしましょう。',
    wishDesc:
      'ほしいものを自分の言葉で書いてください。コンシェルジュが、入力しているそばから、それを本物のミッションとリソースに分解し、近くの合う人やつくり手を見つけ、1つの計画にまとめます。そして、同じものを願う人がほかにもいれば、需要グループになります。',
    wishCta: '願いを開く',
    wishDemoLabel: '入力しているそばから形になる願い',
    wishDemoText:
      '「母に休みの日を贈りたい。スパの施術、おいしい食事、子どもたちのシッター、そして送り迎えをしてくれる人…」',
    wishChips: ['🧸 シッター · 6時間', '🚗 送り迎え', '💆 スパ · 2時間', '🍽 2人分のディナー'],
    wishCoverage: '近くの人から見つかりました',
    wishOnePlan: '1つの願い → 4人の提供者 → 1つの計画。承認するのはあなた、形にするのは提供者です。',
    supTitle: '提供者へ：開く価値があるときだけ開きましょう',
    supDesc:
      '最低人数つきの提案を公開しましょう。「木曜日までに10人が署名したら開催します」。リンクをお客様に送ってください。人数に届けば、全員が署名済みの満席で始められます。届かなくても、費用は一切かかりません。',
    supCta: '最低人数つきの提案を公開する',
    supNote: '提供者は無料です。お客様は、ずっとあなたのお客様です。',
    footA: 'Quorumは、',
    footB: '同意で動くパートナーシップのプラットフォーム、1💗1の入り口です。',
    footCta: 'プラットフォームを見る'
  }
};
