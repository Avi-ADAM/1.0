/** GET /api/cron: one Telegram alert for an outage, and none for a single slow answer. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let up: () => Promise<Response>;
const alerts: string[] = [];

async function ping() {
  const { GET } = await import('./+server.js');
  const answer = GET();
  await vi.advanceTimersByTimeAsync(2000);
  return (await answer).status;
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  alerts.length = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (!String(url).startsWith('https://api.telegram.org/')) return up();
      alerts.push(url);
      return new Response('{}');
    })
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const ok = async () => new Response('{}');
const failing = async () => new Response('', { status: 502 });
const refused = async (): Promise<Response> => {
  throw new TypeError('fetch failed');
};

describe('GET /api/cron', () => {
  it.each([
    ['answers 502', failing],
    ['refuses the connection', refused]
  ])('alerts once while the backend %s, and again on the next outage', async (_name, state) => {
    up = state;
    expect(await ping()).toBe(200);
    expect(await ping()).toBe(200);
    expect(alerts).toHaveLength(1);

    up = ok;
    await ping();
    up = state;
    await ping();
    expect(alerts).toHaveLength(2);
  });

  it('says nothing when the second look finds it up', async () => {
    let calls = 0;
    up = async () => (calls++ === 0 ? failing() : ok());
    await ping();
    expect(alerts).toHaveLength(0);
  });
});
