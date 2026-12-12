import { describe, it, expect } from 'vitest';
import { loadTranslations, locale, t, translatorFor } from './index.js';
import he from './he/bot.json';
import zh from './zh/bot.json';
import en from './en/bot.json';

// The shared instance is what concurrent server requests race on
// (PLAN_MULTILINGUAL_SEO §7). A translator must keep its own language even
// when another caller switches the instance between its creation and its use.
describe('translatorFor', () => {
  it('answers in its own language after another caller switched the shared instance', async () => {
    const trHe = await translatorFor('he');
    const trZh = await translatorFor('zh');
    await loadTranslations('en');
    locale.forceSet('en');

    expect(trHe('bot.noMessageReceived')).toBe(he.noMessageReceived);
    expect(trZh('bot.noMessageReceived')).toBe(zh.noMessageReceived);
    // …and interleaved, each lookup still in its own language.
    expect(trHe('bot.noMessageReceived')).toBe(he.noMessageReceived);
    expect(trZh('bot.noMessageReceived')).toBe(zh.noMessageReceived);
  });

  it('falls back to the default language for an unknown code', async () => {
    const tr = await translatorFor('de');
    expect(tr('bot.noMessageReceived')).toBe(he.noMessageReceived);
  });

  it('is what the bare shared `t` gets wrong', async () => {
    await translatorFor('he');
    locale.forceSet('en'); // another request's load landing
    expect(t.get('bot.noMessageReceived')).toBe(en.noMessageReceived);
  });
});
