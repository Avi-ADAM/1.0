import { describe, expect, it } from 'vitest';
import { NOTICE_LOCALES, fillTemplate } from '$lib/server/notices/translate';

const files = import.meta.glob('../translations/*/hub.json', { eager: true, import: 'default' }) as Record<
  string,
  { sentence: Record<string, string> }
>;
const translator = (lang: string) => (key: string, params?: Record<string, unknown>) =>
  fillTemplate(files[`../translations/${lang}/hub.json`].sentence[key.split('.').pop()!], params, lang, key);

// Each clause of the hub's opening paragraph, rendered the way `$t()` renders
// it, in every locale: no placeholder may survive and 1 must not read as many.
const COUNTED = ['waiting', 'missions', 'overdue', 'leads', 'sales', 'whatsNew', 'found'];

describe('hub.sentence strings', () => {
  for (const lang of NOTICE_LOCALES) {
    const t = translator(lang);
    it(`${lang}: every clause renders with its numbers`, () => {
      for (const key of COUNTED) {
        for (const count of [1, 2, 3, 5, 11, 21]) {
          const s = t(`hub.sentence.${key}`, { count });
          expect(s, `${key} ${count}`).not.toMatch(/[{}]/);
          expect(s.length, `${key} ${count}`).toBeGreaterThan(3);
          // Arabic says two with the dual form alone (أمران), no digit.
          if (count > 1 && !(lang === 'ar' && count === 2)) expect(s, `${key} ${count}`).toContain(String(count));
        }
      }
      const silence = t('hub.sentence.silence', { when: 'WHEN' });
      expect(silence).toContain('WHEN');
      expect(t('hub.sentence.caughtUp')).not.toMatch(/[{}]/);
    });
  }
});
