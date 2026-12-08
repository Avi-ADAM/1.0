import { describe, it, expect } from 'vitest';
import { qids } from '../../routes/api/send/qids.js';
import { READ_QIDS } from './readQids.generated.js';
import { deriveReadQids, isReadQid } from './deriveReadQids.js';

describe('READ_QIDS (device read cache allowlist)', () => {
  it('is exactly what build-read-qids derives from qids.js — run `node scripts/build-read-qids.mjs` if not', () => {
    expect([...READ_QIDS]).toEqual(deriveReadQids(qids as Record<string, unknown>));
  });

  it('never lists a mutation: a replayed write result would fake a success', () => {
    for (const id of READ_QIDS) {
      const text = String((qids as Record<string, unknown>)[id]);
      expect(text, id).not.toMatch(/\bmutation\b/);
    }
  });

  it('keeps most reads', () => {
    expect(READ_QIDS.length).toBeGreaterThan(400);
  });
});

describe('isReadQid', () => {
  it('takes a query and the anonymous shorthand', () => {
    expect(isReadQid('1x', 'query X { a }')).toBe(true);
    expect(isReadQid('1x', '  { a }')).toBe(true);
  });

  it('refuses a mutation, also one hidden after a comment', () => {
    expect(isReadQid('1x', 'mutation M { a }')).toBe(false);
    expect(isReadQid('1x', '# query\nmutation M { a }')).toBe(false);
    expect(isReadQid('1x', 'query Q { a } mutation M { b }')).toBe(false);
  });

  it('refuses anything that touches a credential', () => {
    expect(isReadQid('9inviteByToken', 'query Q { a }')).toBe(false);
    expect(isReadQid('9myKeys', 'query Q { apiKeys { id } }')).toBe(false);
    expect(isReadQid('9x', 'query Q { user { resetPasswordToken } }')).toBe(false);
  });

  it('refuses a non-string', () => {
    expect(isReadQid('1x', undefined)).toBe(false);
    expect(isReadQid('1x', () => 'query')).toBe(false);
  });
});
