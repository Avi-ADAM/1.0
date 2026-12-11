import { describe, it, expect, vi } from 'vitest';

const generate = vi.fn(async (): Promise<{ boards: { title: string; descrip: string; rationale: string; items: Record<string, unknown>[] }[]; siteUsed: unknown }> => ({
  boards: [{ title: 'b', descrip: '', rationale: '', items: [{ kind: 'mission', name: 'Build it', nhours: 10, valph: 100 }] }],
  siteUsed: null
}));

vi.mock('$lib/server/planning/seedPlan.js', () => ({ generateSeedPlan: generate }));
vi.mock('@mastra/core/agent', () => ({ Agent: class {} }));
vi.mock('../../../mastra/lib/createModel', () => ({ createModelChain: () => null }));
vi.mock('$env/dynamic/private', () => ({ env: { EXHIBIT_KEY: 'fair-stand-key-2026' } }));

const { expectedPass } = await import('$lib/server/exhibit/pass');

const { POST } = await import('./+server');

const IDEA = 'A neighbourhood bakery with sourdough bread and a weekend baking class for parents and kids.';

function call(body: unknown, ip = '10.0.0.1', pass: string | null = null) {
  return POST({
    request: new Request('http://x/api/vision-preview', { method: 'POST', body: JSON.stringify(body) }),
    getClientAddress: () => ip,
    cookies: { get: () => pass ?? undefined }
  } as never);
}

describe('POST /api/vision-preview', () => {
  it('refuses short text and a filled honeypot without calling the model', async () => {
    expect((await call({ text: 'short' })).status).toBe(400);
    expect((await call({ text: IDEA, website: 'spam' })).status).toBe(400);
    expect((await call({ text: 'x'.repeat(1501) })).status).toBe(400);
    expect(generate).not.toHaveBeenCalled();
  });

  it('returns the reduced preview', async () => {
    const res = await call({ text: IDEA }, '10.0.0.2');
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.preview.missions[0]).toMatchObject({ name: 'Build it', share: 100 });
  });

  it('allows three tries an hour per address, then 429 before the model', async () => {
    generate.mockClear();
    const ip = '10.0.0.3';
    for (let i = 0; i < 3; i++) expect((await call({ text: IDEA }, ip)).status).toBe(200);
    const res = await call({ text: IDEA }, ip);
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBeTruthy();
    expect(generate).toHaveBeenCalledTimes(3);
    // Another address is unaffected.
    expect((await call({ text: IDEA }, '10.0.0.4')).status).toBe(200);
  });

  it('refuses exhibit mode without the kiosk pass, before the model', async () => {
    generate.mockClear();
    expect((await call({ text: IDEA, mode: 'exhibit' }, '10.0.0.5')).status).toBe(403);
    expect((await call({ text: IDEA, mode: 'exhibit' }, '10.0.0.5', 'forged')).status).toBe(403);
    expect(generate).not.toHaveBeenCalled();
  });

  it('gives the kiosk short texts and its own quota, not the per-address one', async () => {
    const pass = expectedPass('fair-stand-key-2026');
    const ip = '10.0.0.6';
    for (let i = 0; i < 5; i++) {
      expect((await call({ text: 'A repair café', mode: 'exhibit' }, ip, pass)).status).toBe(200);
    }
    // The planner is told the kiosk's floor, or it would drop a short idea as empty (422).
    expect(generate).toHaveBeenLastCalledWith('A repair café', expect.any(Function), { minLength: 3 });
    // Still too short even for the kiosk.
    expect((await call({ text: 'ca', mode: 'exhibit' }, ip, pass)).status).toBe(400);
  });

  it('streams the kiosk one draft from one call, with a priced product', async () => {
    const pass = expectedPass('fair-stand-key-2026');
    generate.mockClear();
    generate.mockImplementation(async () => ({
      boards: [
        {
          title: 'b',
          descrip: '',
          rationale: '',
          items: [
            { kind: 'mission', name: 'Fix things', nhours: 10, valph: 100 },
            { kind: 'product', name: 'Monthly repairs', price: 49 }
          ]
        }
      ],
      siteUsed: null
    }));
    const res = await call({ text: 'A repair café', mode: 'exhibit' }, '10.0.0.7', pass);
    expect(res.headers.get('content-type')).toContain('application/x-ndjson');
    expect(res.headers.get('x-accel-buffering')).toBe('no');
    const lines = (await res.text()).trim().split('\n').map((l) => JSON.parse(l));
    expect(generate).toHaveBeenCalledTimes(1);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ ok: true, stage: 'draft' });
    expect(lines[0].preview.products).toEqual(['Monthly repairs']);
    expect(lines[0].preview.productPrices).toEqual([49]);
  });

  it('tells the kiosk when neither draft came out', async () => {
    const pass = expectedPass('fair-stand-key-2026');
    generate.mockImplementation(async () => {
      throw new Error('busy');
    });
    const res = await call({ text: 'A repair café', mode: 'exhibit' }, '10.0.0.8', pass);
    expect((await res.text()).trim()).toBe(JSON.stringify({ ok: false, stage: 'done', reason: 'empty' }));
  });

  it('gives /play the assistant with no pass: short texts, one streamed draft, its own quota per address', async () => {
    generate.mockReset();
    generate.mockImplementation(async () => ({
      boards: [{ title: 'b', descrip: '', rationale: '', items: [{ kind: 'mission', name: 'Fix things', nhours: 10, valph: 100 }] }],
      siteUsed: null
    }));
    const ip = '10.0.1.1';
    for (let i = 0; i < 10; i++) {
      const res = await call({ text: 'A repair café', mode: 'play' }, ip);
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toContain('application/x-ndjson');
    }
    expect(generate).toHaveBeenLastCalledWith('A repair café', expect.any(Function), { minLength: 3 });
    const over = await call({ text: 'A repair café', mode: 'play' }, ip);
    expect(over.status).toBe(429);
    expect(generate).toHaveBeenCalledTimes(10);
    // Another address plays on, and /play's quota is not /vision's.
    expect((await call({ text: 'A repair café', mode: 'play' }, '10.0.1.2')).status).toBe(200);
    expect((await call({ text: IDEA }, ip)).status).toBe(200);
  });

  it('still refuses a text too short to be an idea on /play', async () => {
    generate.mockClear();
    expect((await call({ text: 'ab', mode: 'play' }, '10.0.1.3')).status).toBe(400);
    expect(generate).not.toHaveBeenCalled();
  });
});
