<script lang="ts">
  import {
    Button,
    Container,
    Head,
    Heading,
    Hr,
    Html,
    Img,
    Preview,
    Section,
    Text
  } from 'svelty-email';
  // A mail has no money context: the sender passes the rikma's currency.
  import { formatMoney } from '$lib/money/format.js';

  /**
   * Monthly recurring-sale cycle email (PLAN_RECURRING_SALES).
   * Sent by /api/monthi when a new monthly cycle opens on a standing order.
   *
   * role 'holder'   → the money-holder: "report how much came in this month"
   *                   (CTA → sales-center).
   * role 'customer' → the paying customer: "report how much you transferred"
   *                   (CTA → deals).
   *
   * @typedef {Object} Props
   * @property {string} [username]
   * @property {string} [productName]   - e.g. "ריטיינר חודשי"
   * @property {string} [projectName]
   * @property {number} [expectedAmount]
   * @property {string} [monthLabel]    - e.g. "07/2026"
   * @property {'holder' | 'customer'} [role]
   * @property {string} [lang]
   * @property {string} [previewText]
   */

  /** @type {Props} */
  let {
    username = '',
    productName = '',
    projectName = '',
    expectedAmount = 0,
    monthLabel = '',
    role = 'holder',
    currency = 'ILS',
    lang = 'he',
    previewText = ''
  }: {
    username?: string;
    productName?: string;
    projectName?: string;
    expectedAmount?: number;
    monthLabel?: string;
    role?: 'holder' | 'customer';
    /** The rikma's currency code — the amount is stored in it. */
    currency?: import('$lib/money/currencies.js').CurrencyCode;
    lang?: string;
    previewText?: string;
  } = $props();

  const dir = $derived(lang === 'he' || lang === 'ar' ? 'rtl' : 'ltr');

  const holderTexts = $derived({
    he: {
      title: 'מכירה מתחדשת - דיווח חודשי 🔁',
      greeting: `שלום ${username},`,
      intro: `הגיע הזמן לדווח כמה נכנס החודש (${monthLabel}) מ"${productName}"${projectName ? ` ברקמה "${projectName}"` : ''}.`,
      amountLabel: 'הסכום הצפוי',
      ask: 'היכנסו למרכז המכירות, אשרו או עדכנו את הסכום שנכנס בפועל החודש - גם 0 הוא דיווח (הוראת קבע שבוטלה אפשר לסגור באותו מקום).',
      cta: 'דיווח במרכז המכירות',
      link: 'https://www.1lev1.com/deals/sales-center',
      footer: '1💗1 - קשה לבד? קל ביחד!'
    },
    en: {
      title: 'Recurring sale - monthly report 🔁',
      greeting: `Hello ${username},`,
      intro: `Time to report how much came in this month (${monthLabel}) from "${productName}"${projectName ? ` in "${projectName}"` : ''}.`,
      amountLabel: 'Expected amount',
      ask: 'Go to the sales center and confirm or update what actually came in this month - 0 is a valid report (a cancelled standing order can be closed right there).',
      cta: 'Report in the sales center',
      link: 'https://www.1lev1.com/deals/sales-center',
      footer: '1💗1 - We can together'
    },
    ar: {
      title: 'بيع متكرر - تقرير شهري 🔁',
      greeting: `مرحبا ${username}،`,
      intro: `حان الوقت للإبلاغ عن المبلغ الذي دخل هذا الشهر (${monthLabel}) من "${productName}"${projectName ? ` في "${projectName}"` : ''}.`,
      amountLabel: 'المبلغ المتوقع',
      ask: 'ادخل إلى مركز المبيعات وأكّد أو حدّث المبلغ الفعلي لهذا الشهر - 0 هو تقرير صالح أيضاً.',
      cta: 'الإبلاغ في مركز المبيعات',
      link: 'https://www.1lev1.com/deals/sales-center',
      footer: '1💗1'
    },
    ru: {
      title: 'Повторяющаяся продажа - месячный отчёт 🔁',
      greeting: `Здравствуйте, ${username},`,
      intro: `Пора сообщить, сколько поступило в этом месяце (${monthLabel}) от «${productName}»${projectName ? ` в плетении «${projectName}»` : ''}.`,
      amountLabel: 'Ожидаемая сумма',
      ask: 'Зайдите в центр продаж и подтвердите или обновите фактическую сумму за месяц - 0 тоже считается отчётом.',
      cta: 'Отчёт в центре продаж',
      link: 'https://www.1lev1.com/deals/sales-center',
      footer: '1💗1 - Вместе проще!'
    },
    fr: {
      title: 'Vente récurrente - rapport mensuel 🔁',
      greeting: `Bonjour ${username},`,
      intro: `Il est temps d’indiquer combien est entré ce mois-ci (${monthLabel}) grâce à « ${productName} »${projectName ? ` dans « ${projectName} »` : ''}.`,
      amountLabel: 'Montant attendu',
      ask: 'Rendez-vous dans le centre des ventes et confirmez ou mettez à jour ce qui est réellement entré ce mois-ci - 0 est un rapport valable (un virement permanent annulé peut être clôturé au même endroit).',
      cta: 'Faire le rapport dans le centre des ventes',
      link: 'https://www.1lev1.com/deals/sales-center',
      footer: '1💗1 - Ensemble, on peut'
    },
    zh: {
      title: '定期销售 - 月度申报 🔁',
      greeting: `${username}，您好：`,
      intro: `该申报本月（${monthLabel}）"${productName}"${projectName ? `（里克玛"${projectName}"）` : ''}的实际收入了。`,
      amountLabel: '预计金额',
      ask: '请前往销售中心，确认或更新本月实际收到的金额 - 0 也是有效的申报（已取消的长期付款也可以在那里关闭）。',
      cta: '前往销售中心申报',
      link: 'https://www.1lev1.com/deals/sales-center',
      footer: '1💗1 - 一起，我们做得到'
    },
    hi: {
      title: 'आवर्ती बिक्री - मासिक रिपोर्ट 🔁',
      greeting: `नमस्ते ${username},`,
      intro: `इस महीने (${monthLabel}) "${productName}"${projectName ? ` से रिक्मा "${projectName}" में` : ' से'} कितना आया, यह बताने का समय आ गया है।`,
      amountLabel: 'अपेक्षित राशि',
      ask: 'बिक्री केंद्र में जाइए और इस महीने वास्तव में जो आया उसकी पुष्टि कीजिए या उसे अपडेट कीजिए - 0 भी एक मान्य रिपोर्ट है (रद्द किया गया स्थायी आदेश वहीं बंद किया जा सकता है)।',
      cta: 'बिक्री केंद्र में रिपोर्ट करें',
      link: 'https://www.1lev1.com/deals/sales-center',
      footer: '1💗1 - साथ मिलकर हम कर सकते हैं'
    },
    ja: {
      title: '継続する売上 - 毎月の報告 🔁',
      greeting: `${username}さん、こんにちは。`,
      intro: `今月（${monthLabel}）、「${productName}」${projectName ? `（リクマ「${projectName}」）` : ''}でいくら入ったかを報告する時期になりました。`,
      amountLabel: '見込みの金額',
      ask: '販売センターを開き、今月実際に入った金額を確認するか、更新してください。0も正しい報告です（取りやめになった継続払いも、そこで閉じられます）。',
      cta: '販売センターで報告する',
      link: 'https://www.1lev1.com/deals/sales-center',
      footer: '1💗1 - 一緒なら、できる'
    }
  });

  const customerTexts = $derived({
    he: {
      title: 'הוראת קבע - עדכון חודשי 💳',
      greeting: `שלום ${username},`,
      intro: `נפתח חלון הדיווח החודשי (${monthLabel}) עבור "${productName}"${projectName ? ` של הרקמה "${projectName}"` : ''}.`,
      amountLabel: 'הסכום הצפוי',
      ask: 'היכנסו לעמוד העסקאות ועדכנו כמה העברתם החודש - כך המוכר יוכל לאשרר שהתקבל. גם 0 הוא עדכון לגיטימי.',
      cta: 'עדכון בעמוד העסקאות',
      link: 'https://www.1lev1.com/deals',
      footer: '1💗1 - קשה לבד? קל ביחד!'
    },
    en: {
      title: 'Standing order - monthly update 💳',
      greeting: `Hello ${username},`,
      intro: `The monthly reporting window (${monthLabel}) opened for "${productName}"${projectName ? ` of "${projectName}"` : ''}.`,
      amountLabel: 'Expected amount',
      ask: 'Go to your deals page and report how much you transferred this month, so the seller can confirm receipt. 0 is a valid update too.',
      cta: 'Update on the deals page',
      link: 'https://www.1lev1.com/deals',
      footer: '1💗1 - We can together'
    },
    ar: {
      title: 'أمر دفع دائم - تحديث شهري 💳',
      greeting: `مرحبا ${username}،`,
      intro: `فُتحت نافذة التقرير الشهري (${monthLabel}) لـ "${productName}"${projectName ? ` لدى "${projectName}"` : ''}.`,
      amountLabel: 'المبلغ المتوقع',
      ask: 'ادخل إلى صفحة الصفقات وحدّث المبلغ الذي حوّلته هذا الشهر ليتمكن البائع من تأكيد الاستلام.',
      cta: 'تحديث في صفحة الصفقات',
      link: 'https://www.1lev1.com/deals',
      footer: '1💗1'
    },
    ru: {
      title: 'Постоянное поручение - месячное обновление 💳',
      greeting: `Здравствуйте, ${username},`,
      intro: `Открылось окно месячного отчёта (${monthLabel}) для «${productName}»${projectName ? ` у «${projectName}»` : ''}.`,
      amountLabel: 'Ожидаемая сумма',
      ask: 'Зайдите на страницу сделок и сообщите, сколько вы перевели в этом месяце, чтобы продавец подтвердил получение.',
      cta: 'Обновить на странице сделок',
      link: 'https://www.1lev1.com/deals',
      footer: '1💗1 - Вместе проще!'
    },
    fr: {
      title: 'Virement permanent - mise à jour mensuelle 💳',
      greeting: `Bonjour ${username},`,
      intro: `La fenêtre de rapport mensuel (${monthLabel}) est ouverte pour « ${productName} »${projectName ? ` de « ${projectName} »` : ''}.`,
      amountLabel: 'Montant attendu',
      ask: 'Rendez-vous sur votre page des accords et indiquez combien vous avez viré ce mois-ci, pour que le vendeur puisse confirmer la réception. 0 est aussi une mise à jour valable.',
      cta: 'Mettre à jour sur la page des accords',
      link: 'https://www.1lev1.com/deals',
      footer: '1💗1 - Ensemble, on peut'
    },
    zh: {
      title: '长期付款 - 月度更新 💳',
      greeting: `${username}，您好：`,
      intro: `"${productName}"${projectName ? `（来自"${projectName}"）` : ''}的月度申报窗口（${monthLabel}）已开启。`,
      amountLabel: '预计金额',
      ask: '请前往交易页面，填写您本月转账的金额，以便卖家确认收款。0 也是有效的更新。',
      cta: '在交易页面更新',
      link: 'https://www.1lev1.com/deals',
      footer: '1💗1 - 一起，我们做得到'
    },
    hi: {
      title: 'स्थायी आदेश - मासिक अपडेट 💳',
      greeting: `नमस्ते ${username},`,
      intro: `"${productName}"${projectName ? ` ("${projectName}" का)` : ''} के लिए मासिक रिपोर्टिंग अवधि (${monthLabel}) खुल गई है।`,
      amountLabel: 'अपेक्षित राशि',
      ask: 'अपने सौदों के पेज पर जाइए और बताइए कि इस महीने आपने कितना ट्रांसफ़र किया, ताकि विक्रेता प्राप्ति की पुष्टि कर सके। 0 भी एक मान्य अपडेट है।',
      cta: 'सौदों के पेज पर अपडेट करें',
      link: 'https://www.1lev1.com/deals',
      footer: '1💗1 - साथ मिलकर हम कर सकते हैं'
    },
    ja: {
      title: '継続払い - 毎月の更新 💳',
      greeting: `${username}さん、こんにちは。`,
      intro: `「${productName}」${projectName ? `（「${projectName}」）` : ''}の毎月の報告（${monthLabel}）の受付が始まりました。`,
      amountLabel: '見込みの金額',
      ask: '取引のページで、今月いくら送金したかを入力してください。販売者が受け取りを確認できるようになります。0も正しい報告です。',
      cta: '取引のページで更新する',
      link: 'https://www.1lev1.com/deals',
      footer: '1💗1 - 一緒なら、できる'
    }
  });

  const texts = $derived(role === 'customer' ? customerTexts : holderTexts);
  const t = $derived(texts[lang as keyof typeof texts] || texts.he);

  const fontFamily =
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Oxygen-Sans,Ubuntu,Cantarell,"Helvetica Neue",sans-serif';
  const main = { backgroundColor: '#ffffff', fontFamily };
  const container = { margin: '0 auto', padding: '20px 0 48px', width: '580px' };
  const logo = { height: '40px', width: '40px', margin: '0 auto 20px' };
  const heading = {
    fontSize: '26px',
    fontWeight: 'bold',
    textAlign: 'center' as const,
    margin: '20px 0',
    color: '#FF0092'
  };
  const greeting = { fontSize: '18px', color: '#333333', marginBottom: '12px' };
  const intro = { fontSize: '16px', color: '#555555', margin: '0 0 20px' };
  const amountBox = {
    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    borderRadius: '12px',
    padding: '24px',
    textAlign: 'center' as const,
    margin: '24px 0'
  };
  const amountLabel = { fontSize: '14px', color: '#ffffff', margin: '0 0 6px', opacity: '0.9' };
  const amountText = { fontSize: '40px', fontWeight: 'bold', color: '#ffffff', margin: '0' };
  const ask = { fontSize: '15px', color: '#666666', margin: '20px 0' };
  const buttonStyle = {
    background: 'linear-gradient(135deg, #FF0092 0%, #764ba2 100%)',
    color: '#ffffff',
    padding: '15px 40px',
    borderRadius: '30px',
    fontSize: '18px',
    fontWeight: 'bold',
    textDecoration: 'none'
  };
  const hr = { borderColor: '#e9ecef', margin: '40px 0 20px' };
  const footer = { color: '#999999', fontSize: '14px', textAlign: 'center' as const, margin: '10px 0' };
</script>

<Html lang={lang}>
  <Head />
  <Preview preview={previewText || t.title} />
  <Section style={main} dir={dir}>
    <Container style={container}>
      <Img
        src="https://1lev1.com/brand/icon-coin-192.png"
        width="40"
        height="40"
        style={logo}
        alt="1💗1 Logo"
      />

      <Heading style={heading}>{t.title}</Heading>

      <Text style={greeting}>{t.greeting}</Text>
      <Text style={intro}>{t.intro}</Text>

      {#if expectedAmount}
        <Section style={amountBox}>
          <Text style={amountLabel}>{t.amountLabel}</Text>
          <Heading style={amountText}>{formatMoney(expectedAmount, currency, lang)}</Heading>
        </Section>
      {/if}

      <Text style={ask}>{t.ask}</Text>

      <Section style={{ padding: '20px 0', textAlign: 'center' }}>
        <Button href={t.link} style={buttonStyle}>{t.cta}</Button>
      </Section>

      <Hr style={hr} />
      <Text style={footer}>{t.footer}</Text>
      <Text style={{ ...footer, fontSize: '12px', marginTop: '10px' }}>
        <a href="https://www.1lev1.com" style="color: #FF0092; text-decoration: none;">www.1lev1.com</a>
      </Text>
    </Container>
  </Section>
</Html>
