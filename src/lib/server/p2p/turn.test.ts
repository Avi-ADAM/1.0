import { describe, it, expect, vi, beforeEach } from 'vitest';

const { env } = vi.hoisted(() => ({ env: {} as Record<string, string | undefined> }));
vi.mock('$env/dynamic/private', () => ({ env }));

const { TURN_TTL_S, voiceIceServers } = await import('./turn');
const { DEFAULT_ICE_SERVERS } = await import('./ticket');

const answer = (body: unknown, status = 201) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

beforeEach(() => {
  env.CF_TURN_KEY_ID = 'key';
  env.CF_TURN_API_TOKEN = 'token';
  env.P2P_ICE_SERVERS = undefined;
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('voiceIceServers', () => {
  it('without a TURN key, asks nobody and uses the plain servers', async () => {
    env.CF_TURN_API_TOKEN = '';
    const f = answer({});
    expect(await voiceIceServers(f as any)).toEqual(DEFAULT_ICE_SERVERS);
    expect(f).not.toHaveBeenCalled();
  });

  it('mints expiring credentials, and drops the port browsers refuse', async () => {
    const f = answer({
      iceServers: [
        { urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.cloudflare.com:53'] },
        {
          urls: ['turn:turn.cloudflare.com:3478?transport=udp', 'turn:turn.cloudflare.com:53?transport=udp', 'turns:turn.cloudflare.com:5349?transport=tcp'],
          username: 'u',
          credential: 'c'
        }
      ]
    });
    expect(await voiceIceServers(f as any)).toEqual([
      { urls: ['stun:stun.cloudflare.com:3478'] },
      {
        urls: ['turn:turn.cloudflare.com:3478?transport=udp', 'turns:turn.cloudflare.com:5349?transport=tcp'],
        username: 'u',
        credential: 'c'
      }
    ]);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://rtc.live.cloudflare.com/v1/turn/keys/key/credentials/generate-ice-servers');
    expect((init.headers as any).Authorization).toBe('Bearer token');
    expect(JSON.parse(init.body as string)).toEqual({ ttl: TURN_TTL_S });
  });

  it('takes a single server object as well as a list', async () => {
    const one = { urls: ['turn:t.example:3478'], username: 'u', credential: 'c' };
    expect(await voiceIceServers(answer({ iceServers: one }) as any)).toEqual([one]);
  });

  it('falls back when Cloudflare refuses, fails or answers something else', async () => {
    expect(await voiceIceServers(answer({}, 401) as any)).toEqual(DEFAULT_ICE_SERVERS);
    expect(await voiceIceServers(answer({ iceServers: [{ nope: 1 }] }) as any)).toEqual(DEFAULT_ICE_SERVERS);
    const down = vi.fn(async () => {
      throw new Error('timeout');
    });
    expect(await voiceIceServers(down as any)).toEqual(DEFAULT_ICE_SERVERS);
  });
});
