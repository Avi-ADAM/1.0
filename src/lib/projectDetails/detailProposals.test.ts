import { describe, expect, it } from 'vitest';
import { alreadyProposed, sameName, sameRichText } from './detailProposals';

describe('sameName', () => {
  it('a stored trailing space is not a rename', () => {
    expect(sameName('סתיו', 'סתיו ')).toBe(true);
    expect(sameName('סתיו', 'סתיו חדש')).toBe(false);
  });
});

describe('sameRichText', () => {
  it('the editor wrapper around an untouched description is not an edit', () => {
    expect(sameRichText('<p style="text-align: right">העלית מערכת סתיו לשרתים</p>', 'העלית מערכת סתיו לשרתים')).toBe(true);
    expect(sameRichText(null, '')).toBe(true);
    expect(sameRichText('<p></p>', null)).toBe(true);
  });
  it('what the editor adds on load is not an edit: link attributes, styles, entities', () => {
    expect(
      sameRichText(
        '<p style="text-align: right">פרטים: <a target="_blank" rel="noopener noreferrer nofollow" class="text-barbi underline decoration-gold" href="https://stav-group.com">stav-group.com</a> &amp; עוד</p>',
        '<p>פרטים: <a href="https://stav-group.com">stav-group.com</a> & עוד</p>'
      )
    ).toBe(true);
    expect(sameRichText('<p>כיתה &amp; חדר "צ\'אט"</p>', 'כיתה & חדר "צ\'אט"')).toBe(true);
    expect(sameRichText('<p><strong style="color:red">שלום</strong></p>', '<strong>שלום</strong>')).toBe(true);
  });
  it('a changed link target is still an edit', () => {
    expect(sameRichText('<p><a href="https://a.test">x</a></p>', '<p><a href="https://b.test">x</a></p>')).toBe(false);
  });
  it('a word or formatting change still counts', () => {
    expect(sameRichText('<p>שלום עולם</p>', 'שלום')).toBe(false);
    expect(sameRichText('<p><strong>שלום</strong></p>', '<p>שלום</p>')).toBe(false);
  });
});

describe('alreadyProposed', () => {
  const open = [
    { id: '1', attributes: { kind: 'pubdes', newpubdes: '<p>תיאור חדש</p>' } },
    { id: '2', attributes: { kind: 'newWlink', newWlink: 'https://stav.example' } },
    { id: '3', attributes: { kind: 'pic', newpic: { data: { id: '55' } } } }
  ];
  it('the same change submitted again is skipped', () => {
    expect(alreadyProposed('pubdes', { newpubdes: '<p dir="rtl">תיאור חדש</p>' }, open)).toBe(true);
    expect(alreadyProposed('newWlink', { newWlink: 'https://stav.example' }, open)).toBe(true);
    expect(alreadyProposed('pic', { newpic: { data: { id: '55' } } }, open)).toBe(true);
  });
  it('a different value opens its own vote', () => {
    expect(alreadyProposed('pubdes', { newpubdes: 'משהו אחר' }, open)).toBe(false);
    expect(alreadyProposed('pic', { newpic: { data: { id: '56' } } }, open)).toBe(false);
    expect(alreadyProposed('name', { newname: 'x' }, open)).toBe(false);
  });
});
