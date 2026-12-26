import { beforeEach, describe, expect, it, vi } from 'vitest';

const { executeAction } = vi.hoisted(() => ({ executeAction: vi.fn() }));
vi.mock('../../lib/server/actions/index.js', () => ({ actionService: { executeAction } }));
vi.mock('../../lib/server/adminToken.js', () => ({ adminToken: () => 'service' }));
vi.mock('../../lib/server/mcpContext.js', () => ({
  getMcpContext: () => ({ userId: '5', fetchInstance: (() => {}) as any })
}));

import { createRikmaProductTool } from './shopTools';
import { decodeProductDraft } from '../../lib/prefill/productDraft';

const execute = (input: Record<string, unknown>) => (createRikmaProductTool as any).execute(input);
const lesson = { name: 'שעה אישית עם Claude Code', price: 120, quant: -1, descrip: '<p>שעה אחת על אחת</p>' };

beforeEach(() => {
  executeAction.mockReset();
  executeAction.mockResolvedValue({ success: true, data: { matanotId: '300', projectId: '89' } });
});

describe('createRikmaProduct', () => {
  it('without a rikma creates nothing and returns a link to approve', async () => {
    const out = await execute({ ...lesson, coverUrl: 'https://example.com/a.jpg' });
    expect(executeAction).not.toHaveBeenCalled();
    expect(out).toMatchObject({ success: true, status: 'prepared' });
    expect(out.productId).toBeUndefined();
    expect(out.url.startsWith('https://1lev1.com/me?action=createproduct&draft=d1.')).toBe(true);
    expect(await decodeProductDraft(new URL(out.url).searchParams.get('draft'))).toEqual({
      ...lesson,
      coverUrl: 'https://example.com/a.jpg'
    });
  });

  it('with a new rikma name also only prepares, and says what stayed out', async () => {
    const out = await execute({ ...lesson, newRikmaName: 'הסטודיו', projectId: '89', categories: ['1'], pricingMode: 'quote' });
    expect(executeAction).not.toHaveBeenCalled();
    expect((await decodeProductDraft(new URL(out.url).searchParams.get('draft')))?.rikmaName).toBe('הסטודיו');
    expect(out.message).toContain('Not carried into the draft: categories, pricingMode');
  });

  it('refuses a draft too long for a link', async () => {
    let seed = 42;
    const next = () => (seed = (seed * 1103515245 + 12345) % 2147483648);
    const descrip = Array.from({ length: 4000 }, () => String.fromCharCode(0x4e00 + ((next() >> 8) % 20000))).join('');
    const out = await execute({ ...lesson, descrip });
    expect(out).toMatchObject({ success: false, status: 'tooLong' });
    expect(out.url).toBeUndefined();
  });

  it('in a rikma of the user still creates at once', async () => {
    const out = await execute({ ...lesson, projectId: '89' });
    expect(executeAction.mock.calls[0][0]).toBe('createPersonalMatanot');
    expect(executeAction.mock.calls[0][1]).toMatchObject({ projectId: '89', quant: -1 });
    expect(out).toMatchObject({ success: true, productId: '300', projectId: '89' });
  });
});
