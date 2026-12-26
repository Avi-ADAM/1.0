import { describe, expect, it } from 'vitest';
import { oneLine } from '$lib/seo/shareMeta.js';
import { htmlExcerpt } from './htmlExcerpt';
import { unescapeMarkup } from './junkText';

/** What old rows hold in a description, and the words a page may show for it. */
const ROWS: [string | null, string][] = [
  ['null', ''],
  ['<p>undefined</p>', ''],
  [null, ''],
  ["\\<p\\>new features, it\\'s time\\<\\p\\>", "new features, it's time"],
  ['<p style="text-align: right">plain words</p>', 'plain words'],
  ['null pointer hunt', 'null pointer hunt']
];

describe('a description as words', () => {
  it('is the same in a card and in a share preview: no tags, no backslashes, no "null"', () => {
    for (const [stored, shown] of ROWS) {
      expect(htmlExcerpt(stored)).toBe(shown);
      expect(oneLine(stored)).toBe(shown);
    }
  });

  it('leaves a backslash that escapes no markup', () => {
    expect(unescapeMarkup('C:\\work')).toBe('C:\\work');
  });
});
