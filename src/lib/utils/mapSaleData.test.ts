import { describe, expect, it } from 'vitest';
import { mapSaleData } from './levDataExtractors';

const person = (id: string, username: string) => ({ id, attributes: { username } });
const transfer = (id: string, from: string, confirmed = false) => ({
  id,
  attributes: { usersend: { data: { id: from } }, confirmed }
});
const deal = (halukas: any[]) => ({
  id: '9',
  attributes: {
    users_permissions_users: { data: [person('1', 'יעל'), person('2', 'דני')] },
    halukas: { data: halukas },
    matanots: { data: [] },
    forums: { data: [] }
  }
});
const me = (id: string) => ({ id, attributes: { username: '' } });

describe('mapSaleData — a deal several people pay for', () => {
  it('shows each customer themself and their own transfer', () => {
    const sheirut = deal([transfer('70', '1'), transfer('71', '2')]);
    const second = mapSaleData(sheirut, '5', me('2'), 'buy');
    expect(second).toMatchObject({ customerId: '2', customerName: 'דני', halukaId: '71' });
    expect(second.customers?.map((c) => c.id)).toEqual(['1', '2']);
    expect(mapSaleData(deal([transfer('70', '1')]), '5', me('2'), 'buy').halukaId).toBeNull();
  });

  it('shows the seller the transfer that still waits, with whoever sent it', () => {
    const sheirut = deal([transfer('70', '1', true), transfer('71', '2')]);
    expect(mapSaleData(sheirut, '5', me('4'), 'sale')).toMatchObject({ customerId: '2', halukaId: '71' });
  });
});
