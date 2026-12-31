<script>
	import { isLocale } from '$lib/i18n/locales.js';
	// The two mails an account needs: confirm the address, choose a new password
	// ($lib/server/auth/mail.ts). They go to whatever address was typed into a
	// form, so nothing the caller wrote rides along: no name, no greeting by name.
	//
	// Tables indexed by the RECIPIENT's language, the allowed kind.
	import { Button, Container, Head, Heading, Hr, Html, Img, Preview, Section, Text } from 'svelty-email';

	/**
	 * @typedef {Object} Props
	 * @property {'confirm' | 'reset'} [kind]
	 * @property {string} [link]
	 * @property {string} [lang]
	 */

	/** @type {Props} */
	let { kind = 'confirm', link = '', lang = 'he' } = $props();

	const COPY = {
		confirm: {
			he: { title: 'נשאר לאשר את המייל', body: 'לחיצה על הכפתור מאשרת שהכתובת הזאת שלכם, ומכניסה אתכם ישר פנימה.', button: 'לאישור ולהמשך', note: 'לא נרשמתם ל-1💗1? אפשר להתעלם מהמייל הזה, ולא יקרה דבר.' },
			en: { title: 'One step left: confirm your email', body: 'The button confirms that this address is yours and takes you straight in.', button: 'Confirm and continue', note: 'Did not sign up to 1💗1? You can ignore this email and nothing will happen.' },
			ar: { title: 'بقي تأكيد البريد الإلكتروني', body: 'الضغط على الزر يؤكد أن هذا العنوان لك ويدخلك مباشرة.', button: 'تأكيد ومتابعة', note: 'لم تسجّل في 1💗1؟ يمكنك تجاهل هذه الرسالة ولن يحدث شيء.' },
			ru: { title: 'Осталось подтвердить почту', body: 'Кнопка подтвердит, что этот адрес ваш, и сразу откроет сайт.', button: 'Подтвердить и продолжить', note: 'Не регистрировались в 1💗1? Просто не обращайте внимания на это письмо: ничего не произойдёт.' },
			es: { title: 'Solo falta confirmar tu correo', body: 'El botón confirma que esta dirección es tuya y te lleva directamente adentro.', button: 'Confirmar y continuar', note: '¿No te registraste en 1💗1? Puedes ignorar este correo y no pasará nada.' },
			fr: { title: 'Il reste à confirmer votre adresse', body: 'Le bouton confirme que cette adresse est la vôtre et vous fait entrer directement.', button: 'Confirmer et continuer', note: 'Vous ne vous êtes pas inscrit à 1💗1 ? Ignorez ce message, il ne se passera rien.' },
			zh: { title: '只差确认邮箱', body: '点击按钮即可确认这是您的邮箱，并直接进入网站。', button: '确认并继续', note: '没有注册过 1💗1？忽略这封邮件即可，不会发生任何事。' },
			hi: { title: 'बस ईमेल की पुष्टि बाकी है', body: 'बटन दबाने से पुष्टि होती है कि यह पता आपका है, और आप सीधे अंदर पहुँच जाते हैं।', button: 'पुष्टि करें और आगे बढ़ें', note: '1💗1 पर पंजीकरण नहीं किया? इस ईमेल को अनदेखा करें, कुछ नहीं होगा।' },
			ja: { title: 'あとはメールアドレスの確認だけです', body: 'ボタンを押すと、このアドレスがご本人のものだと確認され、そのままログインできます。', button: '確認して続ける', note: '1💗1に登録した覚えがない場合は、このメールを無視してください。何も起こりません。' }
		},
		reset: {
			he: { title: 'בחירת סיסמה חדשה', body: 'הקישור תקף לשעה, ופועל פעם אחת. אחרי ההחלפה כל המכשירים האחרים שמחוברים לחשבון יתנתקו.', button: 'לבחירת סיסמה חדשה', note: 'לא ביקשתם? אפשר להתעלם מהמייל הזה. הסיסמה לא השתנתה.' },
			en: { title: 'Choose a new password', body: 'The link works once, within an hour. After the change, every other device signed in to the account is disconnected.', button: 'Choose a new password', note: 'Did not ask for this? You can ignore this email. Your password has not changed.' },
			ar: { title: 'اختيار كلمة مرور جديدة', body: 'الرابط صالح لساعة واحدة ويعمل مرة واحدة. بعد التغيير تنقطع كل الأجهزة الأخرى المتصلة بالحساب.', button: 'اختيار كلمة مرور جديدة', note: 'لم تطلب ذلك؟ يمكنك تجاهل هذه الرسالة. كلمة المرور لم تتغيّر.' },
			ru: { title: 'Новый пароль', body: 'Ссылка действует один час и срабатывает один раз. После смены пароля все остальные устройства будут отключены от аккаунта.', button: 'Выбрать новый пароль', note: 'Не запрашивали? Не обращайте внимания на это письмо. Пароль не изменился.' },
			es: { title: 'Elige una contraseña nueva', body: 'El enlace vale una hora y funciona una sola vez. Tras el cambio, los demás dispositivos conectados a la cuenta se desconectan.', button: 'Elegir una contraseña nueva', note: '¿No lo pediste? Puedes ignorar este correo. Tu contraseña no ha cambiado.' },
			fr: { title: 'Choisir un nouveau mot de passe', body: 'Le lien est valable une heure et ne fonctionne qu’une fois. Après le changement, tous les autres appareils connectés au compte sont déconnectés.', button: 'Choisir un nouveau mot de passe', note: 'Vous n’avez rien demandé ? Ignorez ce message. Votre mot de passe n’a pas changé.' },
			zh: { title: '设置新密码', body: '链接一小时内有效，只能使用一次。更改后，登录此账户的其他设备都会断开。', button: '设置新密码', note: '不是您本人的请求？忽略这封邮件即可，您的密码没有改变。' },
			hi: { title: 'नया पासवर्ड चुनें', body: 'यह लिंक एक घंटे तक मान्य है और एक ही बार काम करता है। बदलने के बाद खाते से जुड़े बाकी सभी डिवाइस डिस्कनेक्ट हो जाएँगे।', button: 'नया पासवर्ड चुनें', note: 'आपने यह नहीं माँगा? इस ईमेल को अनदेखा करें। आपका पासवर्ड नहीं बदला है।' },
			ja: { title: '新しいパスワードを決める', body: 'リンクは1時間有効で、使えるのは1回だけです。変更すると、このアカウントにログインしているほかの端末はすべてログアウトされます。', button: '新しいパスワードを決める', note: '心当たりがない場合は、このメールを無視してください。パスワードは変わっていません。' }
		}
	};

	const L = $derived(isLocale(lang) ? lang : 'he');
	const isRtl = $derived(L === 'he' || L === 'ar');
	const copy = $derived((COPY[kind] ?? COPY.confirm)[L]);

	const fontFamily =
		'-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Oxygen-Sans,Ubuntu,Cantarell,"Helvetica Neue",sans-serif';
	const container = $derived({
		margin: '0 auto',
		padding: '20px 0 48px',
		width: '580px',
		maxWidth: '100%',
		direction: /** @type {'rtl' | 'ltr'} */ (isRtl ? 'rtl' : 'ltr'),
		textAlign: /** @type {'right' | 'left'} */ (isRtl ? 'right' : 'left')
	});
	const paragraph = { fontFamily, fontSize: '16px', lineHeight: '26px', color: '#3c4149' };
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
</script>

<Html lang={L} dir={isRtl ? 'rtl' : 'ltr'}>
	<Head />
	<Preview preview={copy.body} />
	<Section style={{ backgroundColor: '#ffffff' }}>
		<Container style={container}>
			<Img src="https://1lev1.com/brand/icon-coin-192.png" width="48" height="48" alt="1lev1" />
			<Heading style={{ fontFamily, fontSize: '26px', fontWeight: '700', margin: '24px 0 8px' }}>{copy.title}</Heading>
			<Text style={paragraph}>{copy.body}</Text>
			<Section style={{ padding: '16px 0' }}>
				<Button pY={14} style={button} href={link}>{copy.button}</Button>
			</Section>
			<Hr style={{ borderColor: '#e6ebf1', margin: '20px 0' }} />
			<Text style={{ fontFamily, color: '#8898aa', fontSize: '13px', lineHeight: '18px' }}>{copy.note}</Text>
		</Container>
	</Section>
</Html>
