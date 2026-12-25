import { describe, expect, it } from 'vitest';
import { bookOf, namesIn } from './ledgerBook';
import type { Entity } from './ledgerRows';

const one = (id: string, attributes: Record<string, unknown> = {}) => ({ data: { id, attributes } });
const many = (...data: Entity[]) => ({ data });
const project = {
  id: '9',
  attributes: {
    user_1s: many({ id: '1', attributes: { username: 'a' } }),
    finnished_missions: many({ id: '5', attributes: { missionName: 'sewing', users_permissions_user: one('2', { username: 'left' }) } }),
    rikmashes: many({ id: '6', attributes: { name: 'loom', owner_project: one('77', { projectName: 'weavers' }) } }),
    tosplits: many({ id: '3', attributes: { name: 'nov', halukas: many({ id: '8', attributes: { recive_project: one('78', { projectName: 'site' }) } }) } })
  }
} as unknown as Entity;
const line = (account: string, source: string, amount: string, more = {}) => ({ account, source, amount, ...more });

describe('the ledger as a person reads it', () => {
  const book = bookOf(
    [
      line('value/user:2', 'finnished-mission:5', '30000', { basis: { minutes: 180, perhour: 10000 }, because: ['x', 'y'] }),
      line('value/rikma:77', 'rikmash:6', '125050'),
      line('value/user:1', 'rikmash:60', '99999999999999999999'),
      line('value/user:1', 'finnished-mission:51', '-1')
    ],
    namesIn(project)
  );

  it('one page for each holder, the largest first, added up exactly', () => {
    expect(book.pages.map((p) => [p.account, p.total])).toEqual([
      ['value/user:1', 99999999999999999998n],
      ['value/rikma:77', 125050n],
      ['value/user:2', 30000n]
    ]);
    expect(book.total).toBe(book.pages.reduce((n, p) => n + p.total, 0n));
    expect(book.pages[0].lines.map((l) => l.amount)).toEqual([99999999999999999999n, -1n]);
  });

  it('names what the copy knows, also a member who left and a partner rikma', () => {
    expect(book.pages[2].member?.attributes).toEqual({ username: 'left' });
    expect(book.pages[1].rikma).toEqual({ id: '77', name: 'weavers' });
    expect(book.pages[2].lines[0]).toMatchObject({ kind: 'finnished-mission', label: 'sewing', minutes: 180, perhour: 10000, approvals: 2 });
    expect(namesIn(project).get('haluka:8')?.label).toBeNull();
  });

  it('a list that came with ids only still adds up, and says it has no names', () => {
    const bare = bookOf([line('held/user:4', 'sale:1', '500'), line('held/none', 'sale:2', '700')], namesIn(null));
    expect(bare.total).toBe(1200n);
    expect(bare.pages.find((p) => p.account === 'held/user:4')).toMatchObject({ member: { id: '4' }, lines: [{ label: null }] });
  });
});
