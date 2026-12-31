/** The mails an account needs, in the language of whoever gets them. */
import { isLocale } from '$lib/i18n/locales.js';
import { SITE } from '$lib/seo/shareMeta.js';
import { log } from '$lib/server/log.js';
import { sendMailSafe } from '$lib/server/mailer.js';
import type { Mail } from './auth';

const SUBJECT: Record<Mail['kind'], Record<string, string>> = {
  confirm: {
    he: 'אישור המייל שלך ב-1💗1', en: 'Confirm your email at 1💗1', ar: 'تأكيد بريدك في 1💗1', ru: 'Подтвердите почту на 1💗1',
    es: 'Confirma tu correo en 1💗1', fr: 'Confirmez votre adresse sur 1💗1', zh: '确认您在 1💗1 的邮箱', hi: '1💗1 पर अपने ईमेल की पुष्टि करें',
    ja: '1💗1：メールアドレスの確認'
  },
  reset: {
    he: 'סיסמה חדשה ל-1💗1', en: 'A new password for 1💗1', ar: 'كلمة مرور جديدة لـ 1💗1', ru: 'Новый пароль для 1💗1',
    es: 'Una contraseña nueva para 1💗1', fr: 'Un nouveau mot de passe pour 1💗1', zh: '1💗1 新密码', hi: '1💗1 के लिए नया पासवर्ड',
    ja: '1💗1の新しいパスワード'
  }
};

export function linkOf(m: Pick<Mail, 'kind' | 'to' | 'token'>, base = SITE): string {
  const token = encodeURIComponent(m.token);
  return m.kind === 'confirm'
    ? `${base}/confirm-email?confirmation=${token}&e=${encodeURIComponent(m.to)}`
    : `${base}/login/passChange?code=${token}`;
}

/** Never rejects: whoever asked was already answered. */
export async function sendAuthMail(m: Mail): Promise<void> {
  try {
    const lang = m.lang && isLocale(m.lang) ? m.lang : 'he';
    const link = linkOf(m, import.meta.env.DEV ? 'http://localhost:5173' : SITE);
    const [{ render }, { default: AuthMail }] = await Promise.all([import('svelty-email'), import('$lib/components/mail/authMail.svelte')]);
    const props = { kind: m.kind, link, lang };
    const { html, text } = await render(AuthMail, props);
    const sent = await sendMailSafe({ to: m.to, subject: SUBJECT[m.kind][lang], html, text, urgent: true, ...(m.kind === 'reset' ? { goodForMs: 55 * 60_000 } : {}) });
    if (!sent.ok) log.warn('auth mail not sent', { kind: m.kind });
  } catch (e) {
    log.error('auth mail failed', { kind: m.kind, error: (e as Error).name });
  }
}
