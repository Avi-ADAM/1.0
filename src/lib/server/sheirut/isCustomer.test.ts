import { describe, expect, it } from 'vitest';
import { isSheirutCustomer } from './isCustomer';

const res = (pends: string[], customers: string[]) => ({
  data: { sheirutpends: { data: pends.map((id) => ({ id })) }, sheirut: { data: { id: '9', attributes: { users_permissions_users: { data: customers.map((id) => ({ id })) } } } } }
});

describe('isSheirutCustomer', () => {
  it('is whoever asked for it, and everyone who pays for it with them', () => {
    expect(isSheirutCustomer(res(['5'], []), '1')).toBe(true);
    expect(isSheirutCustomer(res([], ['1', '2']), '2')).toBe(true);
  });
  it('is nobody else, and nobody at all when the deal was not read', () => {
    expect(isSheirutCustomer(res([], ['1', '2']), '3')).toBe(false);
    expect(isSheirutCustomer({ data: { sheirutpends: { data: [] }, sheirut: { data: null } } }, '1')).toBe(false);
    expect(isSheirutCustomer(null, '1')).toBe(false);
  });
});
