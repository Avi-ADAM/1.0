// @vitest-environment happy-dom
// The real editor (same extensions as celim/ui/richText.svelte): what it gives
// back for an untouched stored description must never read as a change, or the
// form opens a phantom vote that later overwrites a real one (rikma 76, 2.12).
import { it, expect } from 'vitest';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import { sameRichText } from './detailProposals';

const make = (content: string) => {
  const el = document.createElement('div');
  document.body.appendChild(el);
  const e = new Editor({ element: el, content, parseOptions: { preserveWhitespace: 'full' }, extensions: [
    StarterKit, Link.configure({ openOnClick: false, HTMLAttributes: { class: 'text-barbi underline decoration-gold' } }),
    Highlight.configure({ multicolor: true }),
    TextAlign.configure({ types: ['heading', 'paragraph'], alignments: ['left','right','center','justify'], defaultAlignment: 'right' }),
    Underline] });
  const h = e.getHTML(); e.destroy(); return h;
};

const STAV = `STAV AI (סתיו) – פלטפורמה ישראלית שהופכת יצירות AI למוצרים חיים.

מתארים במשפט מה רוצים – אתר, אפליקציה, משחק או "חדר" עבודה – וה-AI בונה.

• חדרים מוכנים: חדר מסחר, כיתה עם מורה קולי & חדר צ'אט
מחיר: אירוח חינם עד 2GB – משלמים רק על שימוש ב-AI בקרדיטים ($1 לקרדיט).
קהילה ופרטים: יניב רז – 050-537-8108 | stav-group.com`;

const cases: Record<string, string> = {
  oldPlain: 'העלית מערכת סתיו לשרתים',
  stavPlain: STAV,
  stavHtml: STAV.split('\n').map((l) => `<p>${l.replace(/&/g, '&amp;')}</p>`).join(''),
  withLink: '<p>פרטים: <a href="https://stav-group.com">stav-group.com</a> &amp; עוד</p>',
  withBr: '<p>שורה א<br>שורה ב</p>'
};

for (const [name, stored] of Object.entries(cases)) {
  it(`untouched ${name} is not a change`, () => {
    const loaded = make(stored);          // what the form sends untouched
    const again = make(loaded);           // stored editor HTML, loaded again
    expect(sameRichText(loaded, stored), 'first load').toBe(true);
    expect(sameRichText(again, loaded), 'reload of editor html').toBe(true);
  });
}
