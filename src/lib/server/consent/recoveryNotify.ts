// T9b — the emails that make the two waiting periods mean something.
//
// A 72h activation delay protects nobody if the owner never learns a new
// guardian set was signed, and a 24h protest window protects nobody if the
// owner never learns a recovery started. Both go to the account's email. It
// is the one channel a thief holding an unlocked device does not
// automatically hold too.
//
// Recipient-language texts, so an inline { he, en, … } object is the right
// shape here (CLAUDE.md, i18n): $t() renders in the SENDER's locale.
// Fire-and-forget: sendMailSafe never throws, and a failed email must never
// fail the signed action that triggered it.

import type { Locale } from '$lib/i18n/locales.js';
import { isLocale } from '$lib/i18n/locales.js';
import { sendMailSafe } from '$lib/server/mailer.js';
import { userContact, usernamesFor } from './userDirectory';

const SITE = 'https://www.1lev1.com';
type Lang = Locale;
type Kind = 'guardiansChanged' | 'recoveryOpened' | 'recoveryCompleted' | 'nominated' | 'guardianWithdrew';

const TEXT: Record<Kind, Record<Lang, { subject: string; body: (v: Vars) => string }>> = {
  nominated: {
    he: {
      subject: 'ביקשו ממך להיות אפוטרופס לשחזור חשבון',
      body: (v) => `בקשה מאת ${v.name}: להיות בין האפוטרופסים של החשבון ב-1lev1. אם יאבדו כל המכשירים של החשבון, תגיע אליך בקשה לאשר בשיחה או פנים אל פנים שהמכשיר החדש באמת שייך לאותו אדם.\nזה תקף רק אחרי הסכמתך: ${SITE}/me/settings/recovery`
    },
    en: {
      subject: "You've been asked to be an account-recovery guardian",
      body: (v) => `${v.name} asked you to be one of the guardians of their 1lev1 account. If they ever lose every device, you'll be asked to confirm - by voice or in person - that their new device really is theirs.\nIt only counts once you agree: ${SITE}/me/settings/recovery`
    },
    ar: {
      subject: 'طُلب منك أن تكون وصيًّا لاستعادة حساب',
      body: (v) => `طلب ${v.name} أن تكون أحد أوصياء حسابه على 1lev1. إذا فقد كل أجهزته، سيُطلب منك أن تؤكد صوتيًا أو وجهًا لوجه أن جهازه الجديد له فعلًا.\nلا يسري ذلك إلا بعد موافقتك: ${SITE}/me/settings/recovery`
    },
    ru: {
      subject: 'Вас просят стать поручителем для восстановления аккаунта',
      body: (v) => `${v.name} просит вас стать одним из поручителей своего аккаунта в 1lev1. Если он потеряет все устройства, вас попросят подтвердить - голосом или лично, - что новое устройство действительно его.\nЭто вступит в силу только после вашего согласия: ${SITE}/me/settings/recovery`
    },
    es: {
      subject: 'Te pidieron ser aval para recuperar una cuenta',
      body: (v) => `${v.name} te pidió ser uno de los avales de su cuenta en 1lev1. Si alguna vez pierde todos sus dispositivos, se te pedirá confirmar - por voz o en persona - que su nuevo dispositivo es realmente suyo.\nSolo cuenta cuando aceptes: ${SITE}/me/settings/recovery`
    },
    fr: {
      subject: 'On vous demande d’être garant pour la récupération d’un compte',
      body: (v) => `${v.name} vous a demandé d’être l’un des garants de son compte 1lev1. Si cette personne perd un jour tous ses appareils, on vous demandera de confirmer - de vive voix ou en personne - que son nouvel appareil est bien le sien.\nCela ne compte qu’une fois que vous avez accepté : ${SITE}/me/settings/recovery`
    },
    zh: {
      subject: '有人请您担任账户恢复守护人',
      body: (v) => `${v.name} 请您担任其 1lev1 账户的守护人之一。如果对方丢失了所有设备，系统会请您通过语音或当面确认新设备确实属于对方。\n只有在您同意后才会生效：${SITE}/me/settings/recovery`
    },
    hi: {
      subject: 'आपसे खाता-पुनर्प्राप्ति संरक्षक बनने का अनुरोध किया गया है',
      body: (v) => `${v.name} ने आपसे अपने 1lev1 खाते के संरक्षकों में से एक बनने का अनुरोध किया है। अगर उनके सभी डिवाइस कभी खो जाएँ, तो आपसे पुष्टि करने को कहा जाएगा - आवाज़ से या आमने-सामने - कि उनका नया डिवाइस सचमुच उन्हीं का है।\nयह आपकी सहमति के बाद ही मान्य होगा: ${SITE}/me/settings/recovery`
    },
    ja: {
      subject: 'アカウント復元の守り手になる依頼が届きました',
      body: (v) => `${v.name}さんから、1lev1のアカウントの守り手の1人になってほしいという依頼が届きました。すべての端末を失ったとき、新しい端末が本当にその人のものであることを、声で、または直接会って確認していただきます。\n有効になるのは、あなたが同意したあとだけです：${SITE}/me/settings/recovery`
    }
  },
  guardianWithdrew: {
    he: {
      subject: 'אפוטרופס הפסיק לשמש לחשבון שלך',
      body: (v) => `תפקיד האפוטרופס של ${v.name} בחשבון שלך הסתיים. כדאי לבדוק שעדיין יש מספיק אפוטרופסים: ${SITE}/me/settings/recovery`
    },
    en: {
      subject: 'A guardian stepped down from your account',
      body: (v) => `${v.name} is no longer a guardian of your account. Check that you still have enough guardians: ${SITE}/me/settings/recovery`
    },
    ar: {
      subject: 'تنحّى وصي عن حسابك',
      body: (v) => `لم يعد ${v.name} وصيًّا على حسابك. تحقق من أنه ما زال لديك عدد كافٍ من الأوصياء: ${SITE}/me/settings/recovery`
    },
    ru: {
      subject: 'Поручитель вашего аккаунта отказался от роли',
      body: (v) => `${v.name} больше не является поручителем вашего аккаунта. Проверьте, хватает ли у вас поручителей: ${SITE}/me/settings/recovery`
    },
    es: {
      subject: 'Un aval dejó de serlo para tu cuenta',
      body: (v) => `${v.name} ya no es aval de tu cuenta. Comprueba que todavía tienes suficientes avales: ${SITE}/me/settings/recovery`
    },
    fr: {
      subject: 'Un garant s’est retiré de votre compte',
      body: (v) => `${v.name} n’est plus garant de votre compte. Vérifiez que vous avez encore assez de garants : ${SITE}/me/settings/recovery`
    },
    zh: {
      subject: '一位守护人已退出您的账户',
      body: (v) => `${v.name} 不再担任您账户的守护人。请确认您仍有足够的守护人：${SITE}/me/settings/recovery`
    },
    hi: {
      subject: 'एक संरक्षक ने आपके खाते से अपनी भूमिका छोड़ दी',
      body: (v) => `${v.name} अब आपके खाते के संरक्षक नहीं हैं। जाँच लीजिए कि आपके पास अब भी पर्याप्त संरक्षक हैं: ${SITE}/me/settings/recovery`
    },
    ja: {
      subject: '守り手の1人があなたのアカウントから降りました',
      body: (v) => `${v.name}さんは、あなたのアカウントの守り手ではなくなりました。守り手がまだ十分にいるか確認してください：${SITE}/me/settings/recovery`
    }
  },
  guardiansChanged: {
    he: {
      subject: 'נחתמה רשימת אפוטרופסים חדשה לחשבון שלך',
      body: (v) => `מכשיר של החשבון שלך חתם על רשימת אפוטרופסים חדשה. היא תיכנס לתוקף ב-${v.when}.\nאם החתימה לא הגיעה ממך, צריך לבטל את המכשיר ההוא לפני המועד הזה: ${SITE}/me/devices`
    },
    en: {
      subject: 'A new guardian list was signed for your account',
      body: (v) => `A device on your account signed a new list of recovery guardians. It takes effect on ${v.when}.\nIf this wasn't you, revoke that device before then: ${SITE}/me/devices`
    },
    ar: {
      subject: 'تم توقيع قائمة أوصياء جديدة لحسابك',
      body: (v) => `وقّع جهاز على حسابك قائمة جديدة بأوصياء الاستعادة. ستسري في ${v.when}.\nإن لم تكن أنت، ألغِ ذلك الجهاز قبل هذا الموعد: ${SITE}/me/devices`
    },
    ru: {
      subject: 'Для вашего аккаунта подписан новый список поручителей',
      body: (v) => `Устройство вашего аккаунта подписало новый список поручителей для восстановления. Он вступит в силу ${v.when}.\nЕсли это были не вы, отзовите это устройство до этого времени: ${SITE}/me/devices`
    },
    es: {
      subject: 'Se firmó una nueva lista de avales para tu cuenta',
      body: (v) => `Un dispositivo de tu cuenta firmó una nueva lista de avales de recuperación. Entrará en vigor el ${v.when}.\nSi no fuiste tú, revoca ese dispositivo antes de esa fecha: ${SITE}/me/devices`
    },
    fr: {
      subject: 'Une nouvelle liste de garants a été signée pour votre compte',
      body: (v) => `Un appareil de votre compte a signé une nouvelle liste de garants de récupération. Elle prendra effet le ${v.when}.\nSi ce n’était pas vous, révoquez cet appareil avant cette date : ${SITE}/me/devices`
    },
    zh: {
      subject: '您的账户签署了新的守护人名单',
      body: (v) => `您账户上的一台设备签署了新的恢复守护人名单，将于 ${v.when} 生效。\n如果这不是您本人操作，请在此之前撤销那台设备：${SITE}/me/devices`
    },
    hi: {
      subject: 'आपके खाते के लिए संरक्षकों की नई सूची पर हस्ताक्षर हुए',
      body: (v) => `आपके खाते के एक डिवाइस ने पुनर्प्राप्ति संरक्षकों की नई सूची पर हस्ताक्षर किए हैं। यह ${v.when} से लागू होगी।\nअगर यह आपने नहीं किया, तो उससे पहले उस डिवाइस को रद्द कीजिए: ${SITE}/me/devices`
    },
    ja: {
      subject: 'あなたのアカウントの新しい守り手の一覧に署名がありました',
      body: (v) => `あなたのアカウントの端末が、復元の守り手の新しい一覧に署名しました。有効になるのは${v.when}です。\n心当たりがない場合は、それまでにその端末を取り消してください：${SITE}/me/devices`
    }
  },
  recoveryOpened: {
    he: {
      subject: 'התחיל שחזור של החשבון שלך במכשיר חדש',
      body: (v) => `מישהו פתח בקשה לשחזר את החשבון שלך במכשיר חדש (טביעת אצבע ${v.fingerprint}).\nאם הבקשה הגיעה ממך, אין צורך לעשות דבר. אם לא, צריך להיכנס ממכשיר שנמצא אצלך וללחוץ "זה לא אני": ${SITE}/me/settings/recovery\nלאחר אישור האפוטרופסים יש 24 שעות למחות.`
    },
    en: {
      subject: 'A recovery of your account started on a new device',
      body: (v) => `Someone opened a request to recover your account on a new device (fingerprint ${v.fingerprint}).\nIf this is you, there is nothing to do. If not, open this page on a device you still hold and press "This isn't me": ${SITE}/me/settings/recovery\nOnce your guardians approve, you have 24 hours to object.`
    },
    ar: {
      subject: 'بدأت استعادة حسابك على جهاز جديد',
      body: (v) => `فتح أحدهم طلبًا لاستعادة حسابك على جهاز جديد (البصمة ${v.fingerprint}).\nإن كنت أنت فلا حاجة لفعل شيء. وإلا فافتح هذه الصفحة من جهاز ما زال معك واضغط "هذا ليس أنا": ${SITE}/me/settings/recovery\nبعد موافقة الأوصياء لديك 24 ساعة للاعتراض.`
    },
    ru: {
      subject: 'Началось восстановление вашего аккаунта на новом устройстве',
      body: (v) => `Кто-то открыл запрос на восстановление вашего аккаунта на новом устройстве (отпечаток ${v.fingerprint}).\nЕсли это вы, ничего делать не нужно. Если нет, откройте эту страницу на устройстве, которое у вас есть, и нажмите «Это не я»: ${SITE}/me/settings/recovery\nПосле одобрения поручителей у вас есть 24 часа, чтобы возразить.`
    },
    es: {
      subject: 'Comenzó la recuperación de tu cuenta en un dispositivo nuevo',
      body: (v) => `Alguien abrió una solicitud para recuperar tu cuenta en un dispositivo nuevo (huella ${v.fingerprint}).\nSi eres tú, no hace falta hacer nada. Si no, abre esta página en un dispositivo que todavía tengas y pulsa «No soy yo»: ${SITE}/me/settings/recovery\nCuando tus avales aprueben, tienes 24 horas para objetar.`
    },
    fr: {
      subject: 'La récupération de votre compte a commencé sur un nouvel appareil',
      body: (v) => `Quelqu’un a ouvert une demande pour récupérer votre compte sur un nouvel appareil (empreinte ${v.fingerprint}).\nSi c’est vous, il n’y a rien à faire. Sinon, ouvrez cette page sur un appareil que vous avez encore et appuyez sur « Ce n’est pas moi » : ${SITE}/me/settings/recovery\nUne fois que vos garants ont approuvé, vous avez 24 heures pour vous y opposer.`
    },
    zh: {
      subject: '您的账户已在一台新设备上开始恢复',
      body: (v) => `有人提出申请，要在一台新设备上恢复您的账户（指纹 ${v.fingerprint}）。\n如果是您本人，无需任何操作。如果不是，请在您仍持有的设备上打开此页面，并点击"这不是我"：${SITE}/me/settings/recovery\n守护人批准后，您有 24 小时可以提出异议。`
    },
    hi: {
      subject: 'एक नए डिवाइस पर आपके खाते की पुनर्प्राप्ति शुरू हुई',
      body: (v) => `किसी ने एक नए डिवाइस पर आपके खाते की पुनर्प्राप्ति का अनुरोध खोला है (फ़िंगरप्रिंट ${v.fingerprint})।\nअगर यह आप हैं, तो कुछ करने की ज़रूरत नहीं। अगर नहीं, तो जो डिवाइस अब भी आपके पास है उस पर यह पेज खोलिए और "यह मैं नहीं हूँ" दबाइए: ${SITE}/me/settings/recovery\nआपके संरक्षकों की स्वीकृति के बाद आपके पास आपत्ति करने के लिए 24 घंटे हैं।`
    },
    ja: {
      subject: '新しい端末で、あなたのアカウントの復元が始まりました',
      body: (v) => `新しい端末で、あなたのアカウントを復元する依頼が開かれました（フィンガープリント ${v.fingerprint}）。\nご本人の場合は、何もする必要はありません。心当たりがない場合は、手元にある端末からこのページを開き、「これは私ではありません」を押してください：${SITE}/me/settings/recovery\n守り手が承認したあと、24時間は異議を伝えられます。`
    }
  },
  recoveryCompleted: {
    he: {
      subject: 'מכשיר חדש שוחזר לחשבון שלך',
      body: (v) => `מכשיר חדש (טביעת אצבע ${v.fingerprint}) נרשם לחשבון שלך באישור האפוטרופסים. שאר המכשירים הישנים בוטלו.\nאם הבקשה לא הגיעה ממך, צריך לפנות לאפוטרופסים שלך מיד.`
    },
    en: {
      subject: 'A new device was recovered on your account',
      body: (v) => `A new device (fingerprint ${v.fingerprint}) was registered on your account with your guardians' approval. Your old devices were retired.\nIf this wasn't you, contact your guardians right away.`
    },
    ar: {
      subject: 'تمت استعادة جهاز جديد على حسابك',
      body: (v) => `سُجّل جهاز جديد (البصمة ${v.fingerprint}) على حسابك بموافقة أوصيائك، وأُلغيت أجهزتك القديمة.\nإن لم تكن أنت، تواصل مع أوصيائك فورًا.`
    },
    ru: {
      subject: 'На вашем аккаунте восстановлено новое устройство',
      body: (v) => `Новое устройство (отпечаток ${v.fingerprint}) зарегистрировано на вашем аккаунте с одобрения поручителей. Старые устройства отозваны.\nЕсли это были не вы, немедленно свяжитесь с поручителями.`
    },
    es: {
      subject: 'Se recuperó un dispositivo nuevo en tu cuenta',
      body: (v) => `Un dispositivo nuevo (huella ${v.fingerprint}) se registró en tu cuenta con la aprobación de tus avales. Tus dispositivos anteriores quedaron retirados.\nSi no fuiste tú, contacta a tus avales de inmediato.`
    },
    fr: {
      subject: 'Un nouvel appareil a été récupéré sur votre compte',
      body: (v) => `Un nouvel appareil (empreinte ${v.fingerprint}) a été enregistré sur votre compte avec l’approbation de vos garants. Vos anciens appareils ont été retirés.\nSi ce n’était pas vous, contactez immédiatement vos garants.`
    },
    zh: {
      subject: '您的账户恢复了一台新设备',
      body: (v) => `经守护人批准，一台新设备（指纹 ${v.fingerprint}）已注册到您的账户，旧设备均已停用。\n如果这不是您本人操作，请立即联系您的守护人。`
    },
    hi: {
      subject: 'आपके खाते पर एक नया डिवाइस पुनर्प्राप्त किया गया',
      body: (v) => `आपके संरक्षकों की स्वीकृति से एक नया डिवाइस (फ़िंगरप्रिंट ${v.fingerprint}) आपके खाते पर पंजीकृत किया गया। आपके पुराने डिवाइस हटा दिए गए।\nअगर यह आपने नहीं किया, तो तुरंत अपने संरक्षकों से संपर्क कीजिए।`
    },
    ja: {
      subject: '新しい端末があなたのアカウントに復元されました',
      body: (v) => `守り手の承認により、新しい端末（フィンガープリント ${v.fingerprint}）があなたのアカウントに登録されました。以前の端末は取り消されました。\n心当たりがない場合は、すぐに守り手に連絡してください。`
    }
  }
};

type Vars = { when?: string; fingerprint?: string; name?: string };

const LOCALE: Record<Lang, string> = { he: 'he-IL', en: 'en-GB', ar: 'ar', ru: 'ru-RU', es: 'es-ES', fr: 'fr-FR', zh: 'zh-CN', hi: 'hi-IN', ja: 'ja-JP' };

export async function notifyRecovery(
  userId: string,
  kind: Kind,
  vars: { at?: number; fingerprint?: string; otherId?: string } = {}
): Promise<void> {
  try {
    const who = await userContact(userId);
    if (!who) return;
    const lang = (isLocale(who.lang) ? who.lang : 'he') as Lang;
    const when = vars.at
      ? new Date(vars.at).toLocaleString(LOCALE[lang], { dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Jerusalem' })
      : '';
    const t = TEXT[kind][lang];
    const name = vars.otherId ? (await usernamesFor([vars.otherId]))[vars.otherId] ?? '1lev1' : undefined;
    const text = t.body({ when, fingerprint: vars.fingerprint, name });
    const dir = lang === 'he' || lang === 'ar' ? 'rtl' : 'ltr';
    const html = `<div dir="${dir}" style="font-family:sans-serif;line-height:1.6">${text
      .split('\n')
      .map((l) => `<p>${escapeHtml(l)}</p>`)
      .join('')}</div>`;
    await sendMailSafe({ to: who.email, subject: t.subject, text, html, urgent: true });
  } catch (e) {
    console.warn('[recovery-telemetry] notify failed', { userId, kind, error: (e as Error).message });
  }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
