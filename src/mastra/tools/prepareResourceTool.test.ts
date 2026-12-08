import { describe, expect, it } from 'vitest';
import { prepareResourceTool } from './prepareResourceTool';
import { decodeResourceDraft, sanitizeResourceDraft } from '../../lib/prefill/resourceDraft';

const execute = (input: Record<string, unknown>) => (prepareResourceTool as any).execute(input, {});

const draftOf = async (url: string) =>
  decodeResourceDraft(new URL(decodeURIComponent(url)).searchParams.get('draft'));

describe('prepareResourceTool', () => {
  it('carries a recurring server bill with its past receipts into the form link', async () => {
    const out = await execute({
      projectId: '1',
      name: 'שרת VPS',
      descrip: '&lt;p&gt;אחסון &amp; גיבוי&lt;/p&gt;',
      kindOf: 'monthly',
      price: 120,
      recurring: true,
      startDate: '2026-08-01',
      currency: 'usd',
      assignTo: 'self',
      linkto: 'https://example.com/invoice?a=1&b=2',
      backfill: [
        { key: '2026-09', amount: 118.5 },
        { key: '2026-08', amount: 120 }
      ]
    });

    expect(out.status).toBe('prepared');
    expect(out.url.startsWith('https://1lev1.com/moach/1/create?action=createresource&draft=d1.')).toBe(true);
    expect(out.navigation.url.startsWith('/moach/1/create?')).toBe(true);
    expect(out.dropped).toBeUndefined();

    const draft = await draftOf(out.url);
    expect(draft).toMatchObject({
      name: 'שרת VPS',
      descrip: '<p>אחסון & גיבוי</p>',
      kindOf: 'monthly',
      price: 120,
      recurring: true,
      startDate: '2026-08-01',
      currency: 'USD',
      assignTo: 'self',
      linkto: 'https://example.com/invoice?a=1&b=2',
      // Calendar order, whatever order the agent sent.
      backfill: [
        { key: '2026-08', amount: 120 },
        { key: '2026-09', amount: 118.5 }
      ]
    });
    expect(draft).not.toHaveProperty('projectId');
  });

  it('drops and reports what does not fit together', async () => {
    const out = await execute({
      projectId: '5',
      name: 'Laptop',
      kindOf: 'total',
      recurring: true,
      assignTo: '42',
      alreadyReceived: true,
      invite: { email: 'a@b.co' },
      backfill: [{ key: '2026-01', amount: 10 }]
    });
    expect(out.status).toBe('prepared');
    expect(out.dropped).toHaveLength(4);

    const draft = await draftOf(out.url);
    expect(draft).toEqual({ name: 'Laptop', kindOf: 'total', assignTo: '42' });
  });

  it('keeps an invite on an open resource only', async () => {
    const out = await execute({ projectId: '5', name: 'Van', invite: { email: 'not-an-email' } });
    expect((await draftOf(out.url))?.invite).toEqual({});
  });

  it('refuses a draft too long for a link', async () => {
    let seed = 7;
    const next = () => (seed = (seed * 1103515245 + 12345) % 2147483648);
    const descrip = Array.from({ length: 20000 }, () => String.fromCharCode(0x5d0 + (next() % 27))).join('');
    const out = await execute({ projectId: '1', name: 'x', descrip });
    expect([out.success, out.status, out.url]).toEqual([false, 'tooLong', undefined]);
  });
});

describe('sanitizeResourceDraft', () => {
  it('rejects a draft with no name and junk fields', () => {
    expect(sanitizeResourceDraft({ price: 3 })).toBeNull();
    expect(
      sanitizeResourceDraft({
        name: ' x ',
        kindOf: 'weekly',
        price: -1,
        startDate: '2026-13-45',
        assignTo: 'someone; drop',
        location: { mode: 'moon', lat: 200, lng: 10 }
      })
    ).toEqual({ name: 'x' });
  });

  it('keeps a location with a point and a hint', () => {
    expect(
      sanitizeResourceDraft({ name: 'Stall', location: { mode: 'onsite', hint: 'Haifa', lat: 32.8, lng: 35, radiusKm: 5 } })
        ?.location
    ).toEqual({ mode: 'onsite', hint: 'Haifa', lat: 32.8, lng: 35, radiusKm: 5 });
  });
});
