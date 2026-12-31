<script>
	import { isLocale } from '$lib/i18n/locales.js';
	// Confirmation to somebody who reported a bug, an idea or a message to the
	// team (PLAN_EXTERNAL_TASKS_API §4). Sent only when they chose to leave an
	// email, and its job is to close the loop honestly: their report is now a
	// task in the platform's own rikma, with a person's consent attached — not a
	// message in a void.
	//
	// `description` and `username` arrive empty for a guest: a guest's address
	// is whatever they typed, so nothing they wrote may ride along to it
	// ($lib/server/reportConfirmation.ts). Keep the template readable without them.
	//
	// The multi-locale objects here are the allowed kind: they are indexed by the
	// RECIPIENT's language, which $t() cannot express from the server. They are
	// kept free of prop interpolation so the tables stay static and the copy that
	// depends on props is derived in one place below.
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

	/**
	 * @typedef {Object} Props
	 * @property {string} [type]      bug | feature | partnership | contact
	 * @property {string} [description]
	 * @property {string} [username]
	 * @property {boolean} [isGuest]  no account yet → invite them in
	 * @property {string} [link]      where the button goes
	 * @property {any} [previewText]
	 * @property {string} [lang]
	 */

	/** @type {Props} */
	let {
		type = 'contact',
		description = '',
		username = '',
		isGuest = false,
		link = 'https://www.1lev1.com',
		previewText = '',
		lang = 'he'
	} = $props();

	const src1 =
		'https://1lev1.com/brand/icon-coin-192.png';

	const THANKS = { he: 'תודה', en: 'Thank you', ar: 'شكراً', ru: 'Спасибо', es: 'Gracias', fr: 'Merci', zh: '谢谢', hi: 'धन्यवाद', ja: 'ありがとうございます' };

	/** What they sent, named in a way the body sentence can absorb. */
	const KINDS = {
		bug: {
			he: 'התקלה שדיווחת עליה',
			en: 'the bug you reported',
			ar: 'العطل الذي أبلغت عنه',
			ru: 'об ошибке, о которой вы сообщили',
			es: 'el error que reportaste',
			fr: 'le bug que vous avez signalé',
			zh: '您报告的错误',
			hi: 'गड़बड़ी के बारे में आपका संदेश',
			ja: 'お知らせいただいた不具合'
		},
		feature: {
			he: 'הרעיון ששלחת',
			en: 'the idea you sent',
			ar: 'الفكرة التي أرسلتها',
			ru: 'об идее, которую вы прислали',
			es: 'la idea que enviaste',
			fr: 'l’idée que vous avez envoyée',
			zh: '您发来的想法',
			hi: 'आपका भेजा हुआ सुझाव',
			ja: 'お送りいただいたアイデア'
		},
		partnership: {
			he: 'פניית השותפות שלך',
			en: 'your partnership enquiry',
			ar: 'استفسار الشراكة الخاص بك',
			ru: 'о вашем предложении о партнёрстве',
			es: 'tu consulta de colaboración',
			fr: 'votre demande de partenariat',
			zh: '您的合作咨询',
			hi: 'साझेदारी के बारे में आपका संदेश',
			ja: 'パートナーシップについてのお問い合わせ'
		},
		contact: {
			he: 'הפנייה ששלחת',
			en: 'the message you sent',
			ar: 'الرسالة التي أرسلتها',
			ru: 'о вашем сообщении',
			es: 'el mensaje que enviaste',
			fr: 'le message que vous avez envoyé',
			zh: '您发来的消息',
			hi: 'आपका भेजा हुआ संदेश',
			ja: 'お送りいただいたメッセージ'
		}
	};

	// The real content of this email: not "we received it" but "it is now
	// somebody's actual work, and here is how that works here".
	const BODY = {
		he: (/** @type {string} */ k) =>
			`קיבלנו ${k}. אצלנו זה לא נעלם בתיבת דואר: הפנייה נפתחה כמטלה ברקמה שמפתחת את האתר, ואדם מהרקמה לוקח אותה על עצמו. כשמישהו לוקח את המטלה, וכשהיא נסגרת - הסטטוס של הפנייה שלך מתעדכן בהתאם.`,
		en: (/** @type {string} */ k) =>
			`We received ${k}. It does not vanish into an inbox here: it was opened as a task in the rikma that builds this site, and a member there takes it on. When somebody picks it up, and when it is closed, your report's status follows.`,
		ar: (/** @type {string} */ k) =>
			`لقد استلمنا ${k}. لا يختفي هنا في صندوق بريد: فقد فُتح كمهمّة في النسيج الذي يبني هذا الموقع، ويتولّاه أحد الأعضاء. وعندما يأخذه أحدهم، وعندما يُغلق، تتبع حالة بلاغك ذلك.`,
		ru: (/** @type {string} */ k) =>
			`Мы получили ваше сообщение ${k}. Здесь оно не пропадает в почтовом ящике: оно открыто как задача в рикме, которая развивает этот сайт, и участник берёт её на себя. Когда кто-то её принимает и когда она закрывается, статус вашего обращения меняется вслед.`,
		es: (/** @type {string} */ k) =>
			`Hemos recibido ${k}. Aquí no desaparece en una bandeja de entrada: se abrió como una tarea en la rikma que construye este sitio, y un miembro la toma. Cuando alguien la asume, y cuando se cierra, el estado de tu reporte lo sigue.`,
		fr: (/** @type {string} */ k) =>
			`Nous avons reçu ${k}. Ici, cela ne disparaît pas dans une boîte de réception : une tâche a été ouverte dans la rikma qui construit ce site, et un membre la prend en charge. Quand quelqu’un s’en saisit, puis quand elle est close, le statut de votre signalement suit.`,
		zh: (/** @type {string} */ k) =>
			`我们已收到${k}。在这里，它不会消失在收件箱里：它已作为一项待办事项在建设本网站的里克玛中开启，由那里的一位成员接手。有人接手时、事项关闭时，您反馈的状态都会随之更新。`,
		hi: (/** @type {string} */ k) =>
			`हमें ${k} मिल गया है। यहाँ यह किसी इनबॉक्स में खो नहीं जाता: इसे इस साइट को बनाने वाली रिक्मा में एक काम के रूप में खोला गया है, और वहाँ का कोई सदस्य इसे अपने ज़िम्मे लेता है। जब कोई इसे उठाता है, और जब यह पूरा होकर बंद होता है, तो आपके संदेश की स्थिति भी उसी के साथ बदलती है।`,
		ja: (/** @type {string} */ k) =>
			`${k}を受け取りました。ここでは、受信箱の中に消えてしまうことはありません。このサイトをつくるリクマのタスクとして開かれ、そこのメンバーの1人が引き受けます。誰かが引き受けたとき、そして完了したときに、状態も合わせて更新されます。`
	};

	const GUEST_NOTE = {
		he: 'אם תירשמו, תוכלו לעקוב אחרי מה שקורה כאן ואפילו לקחת חלק בעשייה עצמה.',
		en: 'If you sign up, you can follow what happens here - and even take part in the work itself.',
		ar: 'إذا سجّلت، يمكنك متابعة ما يجري هنا، بل والمشاركة في العمل نفسه.',
		ru: 'Если вы зарегистрируетесь, то сможете следить за происходящим - и даже участвовать в самой работе.',
		es: 'Si te registras, podrás seguir lo que ocurre aquí - e incluso participar en el trabajo.',
		fr: 'Si vous vous inscrivez, vous pourrez suivre ce qui se passe ici - et même prendre part au travail lui-même.',
		zh: '注册之后，您可以关注这里的进展 - 甚至亲自参与这项工作。',
		hi: 'अगर आप पंजीकरण करते हैं, तो आप यहाँ जो हो रहा है उस पर नज़र रख सकते हैं - और ख़ुद काम में हिस्सा भी ले सकते हैं।',
		ja: '登録すると、ここで起きていることを追いかけられます。活動そのものに加わることもできます。'
	};

	const CTA_GUEST = {
		he: 'להרשמה',
		en: 'Sign up',
		ar: 'التسجيل',
		ru: 'Зарегистрироваться',
		es: 'Registrarse',
		fr: 'S’inscrire',
		zh: '注册',
		hi: 'पंजीकरण करें',
		ja: '登録する'
	};
	const CTA_USER = {
		he: 'לאתר',
		en: 'Go to the site',
		ar: 'إلى الموقع',
		ru: 'На сайт',
		es: 'Ir al sitio',
		fr: 'Aller sur le site',
		zh: '前往网站',
		hi: 'साइट पर जाएँ',
		ja: 'サイトへ'
	};

	const YOUR_WORDS = {
		he: 'מה שכתבת:',
		en: 'What you wrote:',
		ar: 'ما كتبته:',
		ru: 'Что вы написали:',
		es: 'Lo que escribiste:',
		fr: 'Ce que vous avez écrit :',
		zh: '您写的内容：',
		hi: 'आपने जो लिखा:',
		ja: '書いていただいた内容：'
	};

	const SLOGAN = {
		he: '1💗1 - קשה לבד? קל ביחד!',
		en: '1💗1 - we can, together',
		ar: '1💗1 - معاً نستطيع',
		ru: '1💗1 - вместе мы можем',
		es: '1💗1 - juntos podemos',
		fr: '1💗1 - ensemble, on peut',
		zh: '1💗1 - 一起，我们做得到',
		hi: '1💗1 - साथ मिलकर हम कर सकते हैं',
		ja: '1💗1 - 一緒なら、できる'
	};

	// ── Everything that depends on a prop, resolved once ──────────────────────
	const L = $derived(isLocale(lang) ? lang : 'he');
	const isRtl = $derived(L === 'he' || L === 'ar');
	const kind = $derived((KINDS[type] ?? KINDS.contact)[L]);
	// Japanese names the person first and has no ASCII comma or mark of its own.
	const hello = $derived(
		L === 'ja'
			? `${username ? `${username}さん、` : ''}${THANKS.ja}。`
			: username
				? `${THANKS[L]}, ${username}!`
				: `${THANKS[L]}!`
	);
	const bodyText = $derived(BODY[L](kind));
	const cta = $derived(isGuest ? CTA_GUEST[L] : CTA_USER[L]);

	const fontFamily =
		'-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Oxygen-Sans,Ubuntu,Cantarell,"Helvetica Neue",sans-serif';

	const main = { backgroundColor: '#ffffff' };
	const container = $derived({
		margin: '0 auto',
		padding: '20px 0 48px',
		width: '580px',
		maxWidth: '100%',
		direction: /** @type {'rtl' | 'ltr'} */ (isRtl ? 'rtl' : 'ltr'),
		textAlign: /** @type {'right' | 'left'} */ (isRtl ? 'right' : 'left')
	});
	const heading = { fontFamily, fontSize: '28px', fontWeight: '700', margin: '24px 0 8px' };
	const paragraph = { fontFamily, fontSize: '16px', lineHeight: '26px', color: '#3c4149' };
	const quote = {
		fontFamily,
		fontSize: '15px',
		lineHeight: '24px',
		color: '#525f7f',
		backgroundColor: '#f6f9fc',
		borderInlineStart: '3px solid #d4af37',
		padding: '10px 14px',
		borderRadius: '4px',
		whiteSpace: /** @type {'pre-wrap'} */ ('pre-wrap')
	};
	const button = {
		backgroundColor: '#e91e8c',
		borderRadius: '6px',
		color: '#fff',
		fontFamily,
		fontSize: '15px',
		fontWeight: '700',
		textDecoration: 'none',
		textAlign: /** @type {'center'} */ ('center'),
		display: 'block'
	};
	const ctaSection = { padding: '16px 0' };
	const hr = { borderColor: '#e6ebf1', margin: '20px 0' };
	const footer = { fontFamily, color: '#8898aa', fontSize: '12px', lineHeight: '16px' };
</script>

<Html lang={L} dir={isRtl ? 'rtl' : 'ltr'}>
	<Head />
	<Preview preview={previewText || hello} />
	<Section style={main}>
		<Container style={container}>
			<Img src={src1} width="48" height="48" alt="1lev1" />
			<Heading style={heading}>{hello}</Heading>
			<Text style={paragraph}>{bodyText}</Text>

			{#if description}
				<Text style={paragraph}>{YOUR_WORDS[L]}</Text>
				<Text style={quote}>{description}</Text>
			{/if}

			{#if isGuest}
				<Text style={paragraph}>{GUEST_NOTE[L]}</Text>
			{/if}

			<Section style={ctaSection}>
				<Button pY={14} style={button} href={link}>{cta}</Button>
			</Section>

			<Hr style={hr} />
			<Text style={footer}>{SLOGAN[L]}</Text>
		</Container>
	</Section>
</Html>
