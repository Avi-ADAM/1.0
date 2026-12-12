import { describe, it, expect } from 'vitest';
import { askOpening, askmOpening, cleanOpening } from './openingMessage';

const msg = (content: string, uid: string, createdAt: string) => ({
  id: content,
  attributes: { content, createdAt, users_permissions_user: { data: { id: uid } } }
});

describe('cleanOpening', () => {
  it('drops empty and whitespace', () => {
    expect(cleanOpening('')).toBeNull();
    expect(cleanOpening('   \n')).toBeNull();
    expect(cleanOpening(undefined)).toBeNull();
  });
  it('trims and bounds', () => {
    expect(cleanOpening('  hi ')).toBe('hi');
    expect(cleanOpening('x'.repeat(3000))?.length).toBe(2000);
  });
});

describe('askOpening', () => {
  it('is the first forum message when the candidate wrote it', () => {
    const forums = {
      data: [{ attributes: { messages: { data: [
        msg('second', '9', '2026-12-02T00:00:00Z'),
        msg('hello, I would love to', '7', '2026-12-01T00:00:00Z')
      ] } } }]
    };
    expect(askOpening(forums, '7')).toBe('hello, I would love to');
  });
  it('is none when a member wrote first', () => {
    const forums = { data: [{ attributes: { messages: { data: [
      msg('member asks', '9', '2026-12-01T00:00:00Z'),
      msg('candidate', '7', '2026-12-02T00:00:00Z')
    ] } } }] };
    expect(askOpening(forums, '7')).toBeNull();
  });
  it('is none without a thread', () => {
    expect(askOpening(null, '7')).toBeNull();
    expect(askOpening({ data: [] }, '7')).toBeNull();
  });
});

describe('askmOpening', () => {
  it('reads the earliest entry by the candidate', () => {
    const chat = [
      { why: 'later', ide: '9', zman: '2026-12-02T00:00:00Z', order: 2 },
      { why: 'I have a van', users_permissions_user: { data: { id: '7' } }, zman: '2026-12-01T00:00:00Z', order: 1 }
    ];
    expect(askmOpening(chat, 7)).toBe('I have a van');
  });
  it('falls back to ide for the author', () => {
    expect(askmOpening([{ why: 'hi', ide: '7', zman: '2026-12-01T00:00:00Z' }], '7')).toBe('hi');
  });
  it('is none when someone else wrote first', () => {
    expect(askmOpening([{ why: 'hi', ide: '9', zman: '2026-12-01T00:00:00Z' }], '7')).toBeNull();
  });
});
