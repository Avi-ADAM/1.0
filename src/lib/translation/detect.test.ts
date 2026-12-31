import { describe, it, expect } from 'vitest';
import { detectLang, detectScript, isAlreadyIn, SCRIPT_OF } from './detect.js';

describe('detectScript', () => {
    it('names the dominant script and its share', () => {
        expect(detectScript('פיתוח אתר').script).toBe('hebrew');
        expect(detectScript('عيادة مجتمعية').script).toBe('arabic');
        expect(detectScript('общественная клиника').script).toBe('cyrillic');
        expect(detectScript('community clinic').script).toBe('latin');
    });

    it('ignores digits, punctuation and emoji when counting', () => {
        const { script, letters } = detectScript('רקמה 💗 (2026) — 1,200 ₪');
        expect(script).toBe('hebrew');
        expect(letters).toBe(4);
    });

    it('reports no script at all when there are no letters', () => {
        expect(detectScript('2026-09-07').script).toBe('unknown');
        expect(detectScript('   ').letters).toBe(0);
    });

    it('sees the mixed-script garbage a bad bulk edit leaves behind', () => {
        // A Hebrew word with a Cyrillic ghe (U+0433) sitting inside it, where a
        // Hebrew gimel belongs. It renders as garbage and reorders the RTL run.
        // This is the exact failure `npm run check:script` catches in the JSON
        // files and the exact thing an LLM produces; P2's validator rejects a
        // row on this share. Written in escapes on purpose — spelled out, the
        // literal would be flagged by that very checker.
        const corrupted = '\u05de\u05e4\u0433\u05e9'; // מ פ [Cyrillic г] ש
        const { script, share } = detectScript(corrupted);
        expect(script).toBe('hebrew');
        expect(share).toBeLessThan(1);
    });
});

describe('detectLang', () => {
    it('maps the six decisive scripts to their locale', () => {
        expect(detectLang('פיתוח אתר הזמנות למרפאה').lang).toBe('he');
        expect(detectLang('تطوير موقع حجز لعيادة').lang).toBe('ar');
        expect(detectLang('Разработка сайта бронирования').lang).toBe('ru');
        expect(detectLang('为社区诊所开发预约网站').lang).toBe('zh');
        expect(detectLang('सामुदायिक क्लिनिक के लिए बुकिंग साइट बनाना').lang).toBe('hi');
        expect(detectLang('地域の診療所の予約サイトを作る').lang).toBe('ja');
    });

    it('tells Japanese from Chinese by its kana, though both are written in Han', () => {
        // Mostly Han, and still Japanese.
        expect(detectLang('地域診療所の予約サイト開発').lang).toBe('ja');
        expect(detectLang('買い物').lang).toBe('ja');
        // Half-width kana, and a word of kana alone.
        expect(detectLang('ﾃﾞｻﾞｲﾝ').lang).toBe('ja');
        expect(detectLang('ミーティング').lang).toBe('ja');
        expect(isAlreadyIn('地域の診療所の予約サイト', 'ja')).toBe(true);
        expect(isAlreadyIn('地域の診療所の予約サイト', 'zh')).toBe(false);
        // Han alone says Chinese, and one quoted Japanese brand does not change that.
        expect(detectLang('为社区诊所开发预约网站').lang).toBe('zh');
        expect(detectLang('我们为东京的ソニー商店设计一个新的在线预约网站和支付系统').lang).toBe('zh');
    });

    it('keeps Japanese with a Latin brand in it on the Japanese side', () => {
        expect(detectLang('Acme のためのオンライン予約サイトの開発').lang).toBe('ja');
    });

    it('keeps Hindi with a Latin brand in it on the Hindi side', () => {
        expect(detectLang('Acme के लिए एक ऑनलाइन बुकिंग वेबसाइट बनाना').lang).toBe('hi');
        expect(isAlreadyIn('सामुदायिक क्लिनिक के लिए बुकिंग साइट', 'hi')).toBe(true);
    });

    it('keeps Chinese with a Latin brand in it on the Chinese side', () => {
        expect(detectLang('为 Acme 社区诊所开发一个在线预约网站').lang).toBe('zh');
    });

    it('separates English from Spanish by stop words', () => {
        expect(detectLang('Development of a booking site for a community clinic').lang).toBe('en');
        expect(
            detectLang('Desarrollo de un sitio de reservas para una clínica comunitaria').lang
        ).toBe('es');
    });

    it('separates French from Spanish and English, ignoring the words they share', () => {
        expect(
            detectLang('Développement d’un site de réservation pour une clinique de quartier').lang
        ).toBe('fr');
        expect(detectLang('Nous cherchons des bénévoles pour la boutique').lang).toBe('fr');
        // `la`, `de`, `en` belong to both es and fr: alone they decide nothing.
        expect(detectLang('Casa de la Playa').lang).toBe('unknown');
    });

    it('keeps Hebrew prose with a Latin brand name in it on the Hebrew side', () => {
        expect(detectLang('פיתוח אתר הזמנות עבור Acme').lang).toBe('he');
    });

    it('answers unknown rather than guessing', () => {
        // no letters
        expect(detectLang('1,200 ₪').lang).toBe('unknown');
        expect(detectLang('2026-09-07').lang).toBe('unknown');
        // genuinely mixed — no script holds a majority
        expect(detectLang('shalom שלום').lang).toBe('unknown');
        // Latin, but no stop word either way: a two-word product name is not
        // evidence of a language.
        expect(detectLang('Blue Sofa').lang).toBe('unknown');
        // not a string
        expect(detectLang(undefined as never).lang).toBe('unknown');
    });

    it('never returns a locale with zero confidence', () => {
        for (const s of ['1,200 ₪', 'Blue Sofa', 'shalom שלום']) {
            const d = detectLang(s);
            if (d.lang !== 'unknown') expect(d.confidence).toBeGreaterThan(0);
        }
    });
});

describe('isAlreadyIn — the identity-row test', () => {
    it('is true when the reader already reads the source language', () => {
        expect(isAlreadyIn('Development of a booking site for the clinic', 'en')).toBe(true);
        expect(isAlreadyIn('פיתוח אתר הזמנות למרפאה', 'he')).toBe(true);
    });

    it('is false across languages', () => {
        expect(isAlreadyIn('פיתוח אתר הזמנות למרפאה', 'en')).toBe(false);
    });

    it('an unknown detection is never "already right"', () => {
        expect(isAlreadyIn('Blue Sofa', 'en')).toBe(false);
        expect(isAlreadyIn('Blue Sofa', 'es')).toBe(false);
    });
});

describe('SCRIPT_OF', () => {
    it('covers every locale of the site', () => {
        expect(Object.keys(SCRIPT_OF).sort()).toEqual(['ar', 'en', 'es', 'fr', 'he', 'hi', 'ja', 'ru', 'zh']);
    });
});
