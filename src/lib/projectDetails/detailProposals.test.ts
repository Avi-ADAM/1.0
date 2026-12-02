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
