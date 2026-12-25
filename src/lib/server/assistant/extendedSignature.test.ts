import { describe, expect, it } from 'vitest';
import { extendedIdOf, extendedRowOf } from './extendedSignature';

describe('extendedRowOf', () => {
  it('reads the qid result', () => {
    const r = extendedRowOf({
      data: {
        chezin: {
          data: {
            id: '12',
            attributes: {
              email: 'dana@example.com',
              fullAgreement: true,
              createdAt: '2026-09-29T10:15:00.000Z',
              users_permissions_user: { data: null },
              assistant_sessions: { data: [{ id: 4 }] }
            }
          }
        }
      }
    });
    expect(r).toEqual({
      email: 'dana@example.com',
      fullAgreement: true,
      createdAt: '2026-09-29T10:15:00.000Z',
      userId: null,
      sessionIds: ['4']
    });
  });

  it('is null for a missing row', () => {
    expect(extendedRowOf({ data: { chezin: { data: null } } })).toBeNull();
    expect(extendedRowOf(null)).toBeNull();
  });
});

describe('extendedIdOf', () => {
  it('takes digits only', () => {
    expect(extendedIdOf('123')).toBe('123');
    expect(extendedIdOf(45)).toBe('45');
    expect(extendedIdOf('12 OR 1=1')).toBeNull();
    expect(extendedIdOf('')).toBeNull();
    expect(extendedIdOf(undefined)).toBeNull();
  });
});
