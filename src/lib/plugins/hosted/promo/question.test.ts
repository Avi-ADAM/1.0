import { describe, expect, it } from 'vitest';
import en from '$lib/translations/en/promo.json';
import { normalizeDraft } from '$lib/decision/question';
import { promoQuestion } from './question';
import { normalizeItem, promoPlugin } from './plugin';

const say = (key: string, vars: Record<string, unknown> = {}) =>
  String(key.split('.').slice(1).reduce((o: any, k) => o[k], en)).replace(/{{(\w+)}}/g, (_, k) => String(vars[k]));

const item = normalizeItem({ id: 'i1', title: 'The kitchen reel', type: 'short', status: 'prep', plannedOn: '2027-01-10', script: 'Line one\nLine two' })!;
const other = { id: 'i2', title: 'Another', type: 'short', status: 'idea' };

describe('an item before the rikma', () => {
  it('is a question whose parameters are the item’s own', () => {
    const q = normalizeDraft(promoQuestion(item, say, 'https://www.1lev1.com/moach/5/promo/item/i1'));
    expect(q.title).toContain('The kitchen reel');
    expect(q.answer).toEqual({ go: true, values: { plannedOn: '2027-01-10', hook: null, script: 'Line one\nLine two' } });
    expect(q.fields.map((f) => f.label)).toEqual(['Planned date', 'Opening line', 'Script or text']);
  });

  it('is ready to post as the rikma agreed it', () => {
    const decided = { externalId: 'i1', go: true, values: { plannedOn: '2027-01-12', hook: 'Look', script: null } };
    const all = { item: [item, other] as any[] };
    expect(promoPlugin.onDecision!(decided, all)).toEqual([
      { kind: 'item', data: { id: 'i1', title: 'The kitchen reel', type: 'short', status: 'ready', plannedOn: '2027-01-12', hook: 'Look' } }
    ]);
  });

  it('stays as it is when the rikma says so, when it already went up, and when it is gone', () => {
    const go = { externalId: 'i1', go: true, values: {} };
    expect(promoPlugin.onDecision!({ ...go, go: false }, { item: [item] as any[] })).toEqual([]);
    expect(promoPlugin.onDecision!(go, { item: [{ ...item, status: 'published' }] as any[] })).toEqual([]);
    expect(promoPlugin.onDecision!(go, { item: [other] as any[] })).toEqual([]);
  });
});
