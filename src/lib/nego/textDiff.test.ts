import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { aroundChanges, diffWords, readableText } from './textDiff';

const sideOf = (parts: ReturnType<typeof diffWords>, drop: 'add' | 'del') =>
  parts.filter((p) => p.op !== drop).map((p) => p.text).join('');
const flat = (s: string) => s.replace(/\s+/g, ' ').trim();

describe('what changed in a text', () => {
  it('marks only the words that changed', () => {
    expect(diffWords('דף אחד, שלוש סקיצות, מוכן לפיתוח', 'דף אחד, שתי סקיצות, מוכן לפיתוח')).toEqual([
      { op: 'same', text: 'דף אחד, ' },
      { op: 'del', text: 'שלוש ' },
      { op: 'add', text: 'שתי ' },
      { op: 'same', text: 'סקיצות, מוכן לפיתוח' }
    ]);
  });

  it('keeps a word that only gained a comma, and says so when that is all that changed', () => {
    expect(diffWords('בחצר ולחבר השקיה.', 'בחצר, לחבר השקיה').map((p) => [p.op, p.text.trim()])).toEqual([
      ['same', 'בחצר,'],
      ['del', 'ולחבר'],
      ['add', 'לחבר'],
      ['same', 'השקיה']
    ]);
    expect(diffWords('שלום עולם', 'שלום, עולם').map((p) => p.op)).toEqual(['del', 'add', 'same']);
  });

  it('gives both versions back, whatever they are', () => {
    const text = fc.array(fc.constantFrom('a', 'b', 'c', 'd', '\n'), { maxLength: 25 }).map((w) => w.join(' '));
    fc.assert(
      fc.property(text, text, (a, b) => {
        const parts = diffWords(a, b);
        expect(flat(sideOf(parts, 'del'))).toBe(flat(b));
        expect(flat(sideOf(parts, 'add'))).toBe(flat(a));
      })
    );
  });

  it('a long text does not hang', () => {
    const long = (seed: string) => Array.from({ length: 4000 }, (_, i) => `${seed}${i}`).join(' ');
    expect(diffWords(long('x'), long('y')).map((p) => p.op)).toEqual(['del', 'add']);
  });

  it('reads a description as words, never as markup', () => {
    expect(readableText('<p>שלום &amp; תודה</p><ul><li>אחת</li><li>שתיים</li></ul>')).toBe('שלום & תודה\nאחת\nשתיים');
    expect(readableText([{ type: 'paragraph', children: [{ text: 'a ' }, { text: 'b' }] }])).toBe('a b');
    expect(readableText('undefined')).toBe('');
    expect(readableText(null)).toBe('');
  });

  it('keeps a few words around a change', () => {
    const before = '1 2 3 4 5 6 7 8 9 10 old 11 12 13 14 15 16 17 18';
    const shown = aroundChanges(diffWords(before, before.replace('old', 'new')), 2);
    expect(shown.map((p) => p.text.trim())).toEqual(['… 9 10', 'old', 'new', '11 12 …']);
  });
});
