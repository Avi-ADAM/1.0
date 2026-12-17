import { describe, expect, it } from 'vitest';
import { GET } from './+server';

const TOKEN = '6e3db222dd9d0c1dc8f45c86ab140f57afcaf4c6c8f51603e45010aa4f507621';
const get = (token: string) => GET({ params: { token } } as any) as Response;

describe('Muse host verification file', () => {
  it('answers the exact contents as plain text', async () => {
    const res = get(TOKEN);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/plain');
    expect(await res.text()).toBe(`muse-challenge=${TOKEN}`);
  });

  it('does not vouch for a token we were not given', () => {
    expect(get('someone-elses-token').status).toBe(404);
  });
});
