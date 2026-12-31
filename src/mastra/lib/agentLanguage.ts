/**
 * One answer to "which language does this agent speak?" for all six site
 * locales (PLAN_EN_READINESS stage 5.4).
 *
 * The agents' instructions are mostly Hebrew (for `he`) and English (for
 * everyone else), and several had a `he ? Hebrew : ar ? Arabic : English`
 * chain — so a Russian or Spanish member was told, in the agent's own system
 * prompt, that they speak English. That is how a Hebrew answer leaks into a
 * non-Hebrew conversation: the model follows the explicit language line.
 *
 * `agentLanguageName` fixes the line; `agentLanguageDirective` adds one
 * unmistakable, per-language instruction to every agent, including the ones
 * whose prompt is otherwise Hebrew. These are instructions to a model, not
 * words on a screen — they are deliberately written in each model's own
 * language, which is why they live here rather than in `translations/`.
 */

import { CODES } from '../../lib/i18n/locales.js';
export const AGENT_LANGS = CODES;

const LANGUAGE_NAMES: Record<string, string> = {
    he: 'Hebrew (עברית)',
    en: 'English',
    ar: 'Arabic (العربية)',
    ru: 'Russian (Русский)',
    es: 'Spanish (Español)',
    fr: 'French (Français)',
    zh: 'Simplified Chinese (简体中文)',
    hi: 'Hindi (हिन्दी)',
    ja: 'Japanese (日本語)'
};

/** The name of the reader's language, in English, with its own endonym. */
export function agentLanguageName(lang: string | null | undefined): string {
    return LANGUAGE_NAMES[String(lang ?? 'en')] ?? LANGUAGE_NAMES.en;
}

const DIRECTIVES: Record<string, string> = {
    he: `
## שפת התשובה (חובה)
- שפת המשתמש היא עברית. הבן את הודעת המשתמש בעברית והשב תמיד בעברית, גם אם ההוראות או נתוני הכלים באנגלית.
- פלט מובנה (JSON, ארגומנטים של כלים, מזהים וקישורים) נשאר בתבנית הנדרשת ואינו מתורגם.
- לעולם אל תענה בעברית למשתמש שכותב בשפה אחרת; אם הודעתו בשפה אחרת, ענה בשפתו.`,
    en: `
## Reply language (mandatory)
- The user's language is English. Understand their message in English and always answer in English, even when the instructions or tool data are in another language.
- Structured output (JSON, tool arguments, ids and links) stays in its required format and is not translated.
- Never answer in Hebrew to a user writing in another language; if their message is in another language, answer in theirs.`,
    ar: `
## لغة الإجابة (إلزامي)
- لغة المستخدم هي العربية. افهم رسالته بالعربية وأجب دائماً بالعربية، حتى لو كانت التعليمات أو بيانات الأدوات بلغة أخرى.
- يبقى الإخراج المنظّم (JSON، وسائط الأدوات، المعرّفات والروابط) بصيغته المطلوبة ولا يُترجم.
- لا تُجب بالعبرية أبداً على مستخدم يكتب بلغة أخرى؛ إن كانت رسالته بلغة أخرى فأجب بلغته.`,
    ru: `
## Язык ответа (обязательно)
- Язык пользователя — русский. Понимайте сообщение по-русски и всегда отвечайте по-русски, даже если инструкции или данные инструментов на другом языке.
- Структурированный вывод (JSON, аргументы инструментов, идентификаторы и ссылки) остаётся в требуемом формате и не переводится.
- Никогда не отвечайте на иврите пользователю, пишущему на другом языке; если его сообщение на другом языке, отвечайте на нём.`,
    es: `
## Idioma de la respuesta (obligatorio)
- El idioma del usuario es el español. Entiende su mensaje en español y responde siempre en español, aunque las instrucciones o los datos de las herramientas estén en otro idioma.
- La salida estructurada (JSON, argumentos de herramientas, identificadores y enlaces) conserva su formato y no se traduce.
- Nunca respondas en hebreo a alguien que escribe en otro idioma; si su mensaje está en otro idioma, responde en el suyo.`,
    fr: `
## Langue de la réponse (obligatoire)
- La langue de l’utilisateur est le français. Comprenez son message en français et répondez toujours en français, même si les instructions ou les données des outils sont dans une autre langue.
- La sortie structurée (JSON, arguments d’outils, identifiants et liens) garde son format requis et n’est pas traduite.
- Ne répondez jamais en hébreu à un utilisateur qui écrit dans une autre langue ; si son message est dans une autre langue, répondez dans la sienne.`,
    zh: `
## 回复语言（必须遵守）
- 用户的语言是简体中文。请用中文理解用户的消息，并始终用简体中文回答，即使指令或工具数据是其他语言。
- 结构化输出（JSON、工具参数、标识符和链接）保持所需格式，不做翻译。
- 绝不要用希伯来语回复使用其他语言书写的用户；如果对方的消息是其他语言，就用对方的语言回答。`,
    hi: `
## उत्तर की भाषा (अनिवार्य)
- उपयोगकर्ता की भाषा हिन्दी है। उनका संदेश हिन्दी में समझिए और हमेशा हिन्दी में उत्तर दीजिए, भले ही निर्देश या टूल का डेटा किसी दूसरी भाषा में हो।
- संरचित आउटपुट (JSON, टूल आर्गुमेंट, आईडी और लिंक) अपने आवश्यक प्रारूप में ही रहता है और उसका अनुवाद नहीं किया जाता।
- दूसरी भाषा में लिखने वाले उपयोगकर्ता को कभी हिब्रू में उत्तर न दें; यदि उनका संदेश किसी दूसरी भाषा में है, तो उन्हीं की भाषा में उत्तर दें।`,
    ja: `
## 返答の言語（必須）
- 利用者の言語は日本語です。メッセージを日本語で理解し、指示やツールのデータがほかの言語であっても、必ず日本語（です・ます調）で答えてください。
- 構造化された出力（JSON、ツールの引数、ID、リンク）は必要な形式のままにし、翻訳しないでください。
- ほかの言語で書く利用者に、ヘブライ語で答えてはいけません。メッセージがほかの言語なら、その言語で答えてください。`
};

/** An explicit, per-language instruction appended to every agent's prompt. */
export function agentLanguageDirective(lang: string | null | undefined): string {
    return DIRECTIVES[String(lang ?? 'en')] ?? DIRECTIVES.en;
}
