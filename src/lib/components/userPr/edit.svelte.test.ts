import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { flushSync, mount, tick, unmount } from 'svelte';

vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer: vi.fn() }));
vi.mock('$lib/client/actionClient', () => ({ executeAction: vi.fn() }));

import Edit from './edit.svelte';
import { lang } from '$lib/stores/lang.js';
import { _setVocabMap } from '$lib/translation/vocab.svelte';

/** As the server sends them to a Hebrew reader: one typed in English, one in Hebrew. */
const skills = () => [
  { id: '901', attributes: { skillName: 'אריגת זזז', baseName: 'Zzz weaving', labelLang: 'he', localizations: { data: [] } } },
  { id: '902', attributes: { skillName: 'סריגת זזז', baseName: 'סריגת זזז', labelLang: 'he', localizations: { data: [] } } }
];

let app: Record<string, any> | undefined;
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}')));
  Element.prototype.animate ??= (() => ({ cancel() {}, finished: Promise.resolve() })) as any;
  _setVocabMap('en', { 'סריגת זזז': 'Zzz knitting' });
  _setVocabMap('he', { 'Zzz weaving': 'אריגת זזז' });
  lang.set('he');
});
afterEach(() => {
  if (app) unmount(app);
  app = undefined;
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  _setVocabMap('en', undefined);
  _setVocabMap('he', undefined);
});

for (const addSl of [false, true]) {
  it(`switching from Hebrew to English names the skills again (${addSl ? 'editor open' : 'closed'})`, async () => {
    // The page hands over reactive rows, with the chips not written yet.
    const data = $state(Object.assign(skills(), { selected2: [] as string[] }));
    const onAdd = vi.fn();
    app = mount(Edit, {
      target: document.body,
      props: { data, datan: 'skil', valc: 'skillName', kish: 'skills', addSl, onAdd } as any
    });
    flushSync();
    await tick();
    expect(document.body.textContent).toContain('אריגת זזז');

    lang.set('en');
    flushSync();
    await tick();
    expect(document.body.textContent).toContain('Zzz weaving');
    expect(document.body.textContent).toContain('Zzz knitting');
    expect(document.body.textContent).not.toMatch(/זזז/);
    // Naming them again is not a change to what the member chose.
    expect(onAdd).not.toHaveBeenCalled();
  });
}
