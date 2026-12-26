import { describe, it, expect, vi } from 'vitest';

vi.mock('$lib/server/fulfillment/stock', () => ({ receiptValueOf: async () => null }));
vi.mock('$lib/server/money/notifyMoney.js', () => ({ rikmaMoneyText: async () => String }));

import { submitNegoMaapConfig } from './submitNegoMaap.js';

async function snapshot(reason?: string) {
  const saved: Record<string, any> = {};
  const strapi = {
    async execute(qid: string, vars: any) {
      saved[qid] = vars;
      if (qid !== '151getMaapForVote') return {};
      const mashabetahalich = { data: { id: '4', attributes: { forums: { data: [{ id: '8' }] } } } };
      return { data: { maap: { data: { id: '12', attributes: { quantityDelivered: 100, cycleIndex: 3, vots: [], mashabetahalich } } } } };
    }
  };
  const params = { askId: '12', projectId: '3', newAmount: 80, reason };
  await (submitNegoMaapConfig.graphqlOperation as any)(params, { userId: '7', jwt: 'j', fetch }, { strapi });
  return saved.mrCreateNego.des;
}

describe('the record of a counter-offer', () => {
  it('is a list of blocks, the only shape Strapi keeps, with the reason and its author', async () => {
    const [why, facts] = await snapshot(' המחיר ירד ');
    expect(why).toEqual({ type: 'paragraph', children: [{ type: 'text', text: 'המחיר ירד' }] });
    expect(facts.type).toBe('code');
    expect(JSON.parse(facts.children[0].text)).toEqual({ proposedBy: '7', cycleIndex: 3, oldAmount: 100, newAmount: 80 });
  });

  it('still names the author when no reason was given', async () => {
    expect((await snapshot()).map((b: any) => b.type)).toEqual(['code']);
  });
});
