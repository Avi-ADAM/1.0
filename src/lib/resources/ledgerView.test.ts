import { describe, expect, it } from 'vitest';
import { bookingsFromLegacy } from './bookingsFromLegacy';
import { ledgerNodes, withLedger } from './ledgerView';

const NOW = new Date('2026-12-25T10:00:00Z');
const one = (id: string, attributes: any = {}) => ({ data: { id, attributes } });

/** What `501myResourceBookings` answers for one resource. */
const ledger = (...rows: Array<[id: string, over?: Record<string, any>]>) =>
  ledgerNodes({
    sps: {
      data: [
        {
          id: '9',
          attributes: {
            name: 'Van',
            resource_bookings: {
              data: rows.map(([id, over]) => ({
                id,
                attributes: {
                  start: '2026-11-01T00:00:00Z',
                  end: null,
                  quantity: 1,
                  status: 'confirmed',
                  source: 'rikma',
                  note: null,
                  project: one('5', { projectName: 'Garden' }),
                  ...over
                }
              }))
            }
          }
        }
      ]
    }
  });

const archive = (id: string, over: Record<string, any> = {}) => ({
  id,
  attributes: {
    name: 'Van',
    kindOf: 'rent',
    sqadualed: '2026-11-01T00:00:00Z',
    sqadualef: null,
    sp: one('9', { name: 'Van' }),
    project: one('5', { projectName: 'Garden' }),
    ...over
  }
});
const engine = (id: string, over: Record<string, any> = {}) => ({
  id,
  attributes: { name: 'Van', start: '2026-11-01T00:00:00Z', end: null, status_mashab: 'active', project: one('5', { projectName: 'Garden' }), ...over }
});
const occupancy = (rikmashes: any[] = [], mashabetahaliches: any[] = []) => ({
  rikmashes: { data: rikmashes },
  mashabetahaliches: { data: mashabetahaliches }
});
const calendar = (occ: any, rows: any[]) => withLedger(bookingsFromLegacy(occ, { now: NOW }), rows, occ, NOW);

describe('withLedger', () => {
  it('shows a loan that is in both once, with the ledger’s dates', () => {
    const occ = occupancy([archive('45')]);
    const shown = calendar(occ, ledger(['4', { rikmash: one('45'), end: '2027-02-01T00:00:00Z' }]));
    expect(shown).toMatchObject([{ id: 'booking:4', status: 'active', end: '2027-02-01T00:00:00Z', spId: '9', spName: 'Van' }]);
  });

  it('shows one loan for the two rows the first version of the ledger wrote for it', () => {
    // 3: the candidacy. 4: the delivery, which also knows the archive. Both name the same Maap.
    const maap = one('86', { rikmash: one('45') });
    const shown = calendar(occupancy([archive('45')]), ledger(['3', { maap }], ['4', { maap, rikmash: one('45') }]));
    expect(shown.map((b) => b.id)).toEqual(['booking:4']);
  });

  it('finds a recurring loan through its first cycle, and through the archive of its engine', () => {
    const occ = occupancy([archive('45', { mashabetahalich: one('7') })], [engine('7', { rikmash: one('45') })]);
    expect(calendar(occ, ledger(['1', { maap: one('86', { mashabetahalich: one('7') }) }]))).toHaveLength(1);
    expect(calendar(occ, ledger(['1', { rikmash: one('45') }]))).toHaveLength(1);
  });

  it('matches by dates a row that names no record', () => {
    expect(calendar(occupancy([archive('45')]), ledger(['1']))).toHaveLength(1);
    expect(calendar(occupancy([archive('45')]), ledger(['1', { start: '2026-12-20T00:00:00Z' }]))).toHaveLength(2);
  });

  it('keeps every older loan the ledger knows nothing about', () => {
    const occ = occupancy([archive('45'), archive('46', { sqadualed: '2025-01-01T00:00:00Z', sqadualef: '2025-03-01T00:00:00Z' })]);
    expect(calendar(occ, []).map((b) => b.id)).toEqual(['rikmash:46', 'rikmash:45']);
    expect(calendar(occ, ledger(['4', { rikmash: one('45') }])).map((b) => b.id)).toEqual(['rikmash:46', 'booking:4']);
  });

  it('something given for good stays one day', () => {
    const occ = occupancy([archive('45', { kindOf: 'total' })]);
    expect(calendar(occ, ledger(['4', { rikmash: one('45') }]))).toMatchObject([{ id: 'rikmash:45', handedOver: true }]);
  });

  it('a resource that came back ends the day it came back, whichever side recorded it', () => {
    const released = calendar(occupancy([archive('45')]), ledger(['4', { rikmash: one('45'), status: 'done', end: '2026-12-10T00:00:00Z' }]));
    expect(released).toMatchObject([{ status: 'done', end: '2026-12-10T00:00:00Z' }]);
    // The engine was closed before closing one released the ledger's row.
    const closed = calendar(occupancy([], [engine('7', { finnished: true })]), ledger(['4', { mashabetahalich: one('7') }]));
    expect(closed).toMatchObject([{ id: 'mash:7', status: 'done' }]);
  });

  it('shows a request that is waiting, and not one that lapsed or was withdrawn', () => {
    const shown = calendar(
      occupancy(),
      ledger(
        ['1', { status: 'hold', holdExpiresAt: '2026-12-26T00:00:00Z' }],
        ['2', { status: 'hold', holdExpiresAt: '2026-12-24T00:00:00Z' }],
        ['3', { status: 'cancelled' }]
      )
    );
    expect(shown.map((b) => b.id)).toEqual(['booking:1']);
  });

  it('shows the holder’s own note on dates they blocked, and nobody’s on the rest', () => {
    const shown = calendar(
      occupancy(),
      ledger(
        ['1', { source: 'blackout', project: null, start: '2026-12-28T22:00:00Z', end: '2026-12-30T22:00:00Z', note: 'garage' }],
        ['2', { note: 'backfill · rikmash=12' }]
      )
    );
    expect(shown.map((b) => [b.id, b.status, b.note])).toEqual([
      ['booking:2', 'active', null],
      ['booking:1', 'confirmed', 'garage']
    ]);
  });
});
