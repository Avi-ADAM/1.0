/**
 * /api/report is public, so its confirmation mail must not be a relay
 * (PLAN_PROXY_SECURITY §14.5): a guest gets the fixed template only, at most
 * once per address per day; a signed-in reporter is answered at the address
 * on their account (locals.uid), never at the one the body names. The report
 * itself — Strapi row, rikma mirror — is unchanged; Telegram gets no personal data.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const renderProps = vi.fn();
const mirrorSiteReport = vi.fn(async () => {});

vi.mock('$env/dynamic/private', () => ({
  env: {
    ADMINMONTHER: 'test-admin-token',
    STRAPI_URL: 'http://strapi.test',
    TELEGRAM_BOT_TOKEN_NEW: 'bot',
    NEW_TELEGRAM: 'chat'
  }
}));
vi.mock('$lib/server/siteReportMirror.js', () => ({
  mirrorSiteReport: (...a: unknown[]) => mirrorSiteReport(...(a as []))
}));
vi.mock('$lib/components/mail/siteReportReceived.svelte', () => ({ default: {} }));
// The rendered "HTML" is the props themselves, so a test can see exactly what
// would have reached the inbox.
vi.mock('svelty-email', () => ({
  render: async (_c: unknown, props: Record<string, unknown>) => {
    renderProps(props);
    return { html: JSON.stringify(props), text: '' };
  }
}));

const { POST } = await import('./+server.js');
const { resetGuestConfirmationLimits } = await import('$lib/server/reportConfirmation.js');
const { resetReportLimits } = await import('$lib/server/report/limit');
const { INTERNAL_HEADER, getInternalSecret } = await import('$lib/server/internalSecret.js');

const SPAM = 'Your account is suspended — verify at https://evil.example now';

/** Account rows the mocked Strapi GraphQL knows. */
let accounts: Record<string, { email: string | null; username: string; blocked?: boolean }>;
let graphqlCalls: Array<{ uid: string; auth: string | null }>;
let telegramBodies: any[];
let strapiSaves: any[];
/** Whether the schema of the server behind has the field yet. */
let schemaHasContext: boolean;

function stubStrapi() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init?: RequestInit) => {
      const u = String(input);
      const body = init?.body ? JSON.parse(String(init.body)) : null;
      if (u === 'http://strapi.test/graphql' && String(body.query).includes('createSiteReport(')) {
        if (!schemaHasContext && 'context' in body.variables)
          return new Response(
            JSON.stringify({ errors: [{ message: 'Field "context" is not defined', extensions: { code: 'GRAPHQL_VALIDATION_FAILED' } }] }),
            { status: 400 }
          );
        strapiSaves.push(body.variables);
        return new Response(JSON.stringify({ data: { createSiteReport: { data: { id: '77' } } } }), { status: 200 });
      }
      if (u === 'http://strapi.test/graphql') {
        const uid = body.variables.uid;
        graphqlCalls.push({ uid, auth: new Headers(init?.headers).get('Authorization') });
        const a = accounts[uid];
        return new Response(
          JSON.stringify({ data: { usersPermissionsUser: { data: a ? { id: uid, attributes: a } : null } } }),
          { status: 200 }
        );
      }
      if (u.startsWith('https://api.telegram.org/')) {
        telegramBodies.push(body);
        return new Response('{}', { status: 200 });
      }
      throw new Error(`unexpected fetch ${u}`);
    })
  );
}

function event(body: Record<string, unknown>, opts: { uid?: string | false; ip?: string; internal?: boolean } = {}) {
  const eventFetch = vi.fn(async () => new Response('{}', { status: 200 }));
  return {
    ev: {
      request: new Request('http://localhost/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(opts.internal ? { [INTERNAL_HEADER]: getInternalSecret() } : {}) },
        body: JSON.stringify(body)
      }),
      fetch: eventFetch,
      url: new URL('http://localhost/api/report'),
      locals: { uid: opts.uid ?? false },
      getClientAddress: () => opts.ip ?? '203.0.113.1'
    } as any,
    eventFetch
  };
}

/** The /api/sendMail calls the endpoint made, decoded. */
function mails(eventFetch: ReturnType<typeof vi.fn>) {
  return eventFetch.mock.calls
    .filter(([path]) => path === '/api/sendMail')
    .map(([, init]) => JSON.parse(String((init as RequestInit).body)));
}

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  accounts = { '12': { email: 'owner@account.example', username: 'Dana' } };
  graphqlCalls = [];
  telegramBodies = [];
  strapiSaves = [];
  schemaHasContext = true;
  resetReportLimits();
  renderProps.mockClear();
  mirrorSiteReport.mockClear();
  resetGuestConfirmationLimits();
  stubStrapi();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('guest reporter', () => {
  it('gets the fixed template at the typed address — no description, no name', async () => {
    const { ev, eventFetch } = event({
      type: 'bug',
      description: SPAM,
      userName: 'Click https://evil.example',
      userEmail: ' victim@example.com ',
      lang: 'en'
    });
    const res = await POST(ev);
    expect(res.status).toBe(200);

    const sent = mails(eventFetch);
    expect(sent).toHaveLength(1);
    expect(sent[0].email).toBe('victim@example.com');
    expect(JSON.stringify(sent[0])).not.toContain('evil.example');
    expect(renderProps).toHaveBeenCalledWith(
      expect.objectContaining({ description: '', username: '', isGuest: true, link: 'http://localhost/signup' })
    );
    expect(graphqlCalls).toHaveLength(0);
  });

  it('a body userId without a session is still a guest', async () => {
    const { ev, eventFetch } = event({
      type: 'bug',
      description: SPAM,
      userId: '12',
      userEmail: 'victim@example.com'
    });
    await POST(ev);
    const sent = mails(eventFetch);
    expect(sent).toHaveLength(1);
    expect(sent[0].email).toBe('victim@example.com');
    expect(JSON.stringify(sent[0])).not.toContain('evil.example');
    expect(graphqlCalls).toHaveLength(0);
  });

  it('one confirmation per address per day, whatever the case or IP', async () => {
    const first = event({ type: 'bug', description: 'a', userEmail: 'victim@example.com' }, { ip: '1.1.1.1' });
    await POST(first.ev);
    const again = event({ type: 'bug', description: 'b', userEmail: 'VICTIM@example.com' }, { ip: '2.2.2.2' });
    const res = await POST(again.ev);

    expect(mails(first.eventFetch)).toHaveLength(1);
    expect(mails(again.eventFetch)).toHaveLength(0);
    // The report itself still went through.
    expect(res.status).toBe(200);
    expect(strapiSaves).toHaveLength(2);
    expect(telegramBodies).toHaveLength(2);
  });

  it('a handful of confirmations per IP per hour', async () => {
    let sent = 0;
    for (let i = 0; i < 8; i++) {
      const { ev, eventFetch } = event({ type: 'bug', description: 'x', userEmail: `v${i}@example.com` });
      await POST(ev);
      sent += mails(eventFetch).length;
    }
    expect(sent).toBe(5);
  });

  it('nothing for an address no mailbox could have', async () => {
    const { ev, eventFetch } = event({ type: 'bug', description: 'x', userEmail: 'a@b.c, d@e.f' });
    await POST(ev);
    expect(mails(eventFetch)).toHaveLength(0);
  });

  it('nothing when no address was left', async () => {
    const { ev, eventFetch } = event({ type: 'bug', description: 'x' });
    await POST(ev);
    expect(mails(eventFetch)).toHaveLength(0);
  });
});

describe('signed-in reporter', () => {
  it('is answered at the account address, never the body one, with their words', async () => {
    const { ev, eventFetch } = event(
      { type: 'feature', description: 'please add dark mode', userId: '99', userEmail: 'victim@example.com' },
      { uid: '12' }
    );
    await POST(ev);

    const sent = mails(eventFetch);
    expect(sent).toHaveLength(1);
    expect(sent[0].email).toBe('owner@account.example');
    expect(graphqlCalls).toEqual([{ uid: '12', auth: 'Bearer test-admin-token' }]);
    expect(renderProps).toHaveBeenCalledWith(
      expect.objectContaining({
        description: 'please add dark mode',
        username: 'Dana',
        isGuest: false,
        link: 'http://localhost/lev'
      })
    );
  });

  it('is not rate-limited like a guest', async () => {
    let sent = 0;
    for (let i = 0; i < 3; i++) {
      const { ev, eventFetch } = event({ type: 'bug', description: 'x', userEmail: 'me@x.com' }, { uid: '12' });
      await POST(ev);
      sent += mails(eventFetch).length;
    }
    expect(sent).toBe(3);
  });

  it('nothing when no address was left — the body still decides whether to answer', async () => {
    const { ev, eventFetch } = event({ type: 'bug', description: 'x' }, { uid: '12' });
    await POST(ev);
    expect(mails(eventFetch)).toHaveLength(0);
    expect(graphqlCalls).toHaveLength(0);
  });

  it.each([
    ['unknown account', '404'],
    ['blocked account', 'blocked'],
    ['account without an address', 'noemail']
  ])('nothing for an %s — and no fallback to the body address', async (_label, uid) => {
    accounts.blocked = { email: 'b@x.com', username: 'b', blocked: true };
    accounts.noemail = { email: null, username: 'n' };
    const { ev, eventFetch } = event({ type: 'bug', description: 'x', userEmail: 'victim@example.com' }, { uid });
    const res = await POST(ev);
    expect(res.status).toBe(200);
    expect(mails(eventFetch)).toHaveLength(0);
  });
});

describe('the report itself is unchanged', () => {
  it('saves the whole row, and tells Telegram only that it exists', async () => {
    const { ev } = event(
      {
        type: 'bug',
        description: SPAM,
        page: '/lev?mail=typed@example.com',
        userId: '12',
        userName: 'Dana',
        userEmail: 'typed@example.com',
        lang: 'he'
      },
      { uid: '12' }
    );
    const res = await POST(ev);
    expect(await res.json()).toEqual({ success: true, strapiId: 77 });

    expect(strapiSaves[0]).toMatchObject({
      type: 'bug',
      description: SPAM,
      page: '/lev?mail=typed@example.com',
      userId: '12',
      userName: 'Dana',
      userEmail: 'typed@example.com',
      lang: 'he'
    });
    expect(mirrorSiteReport).toHaveBeenCalledTimes(1);
    expect(telegramBodies[0].text).toContain('#77');
    for (const personal of [SPAM, 'typed@example.com', 'Dana']) {
      expect(telegramBodies[0].text).not.toContain(personal);
    }
  });

  it('still refuses an empty description', async () => {
    const { ev, eventFetch } = event({ type: 'bug', description: '  ', userEmail: 'v@example.com' });
    const res = await POST(ev);
    expect(res.status).toBe(400);
    expect(eventFetch).not.toHaveBeenCalled();
  });
});

describe('who it is from, and how many', () => {
  it('a userId in the body is a claim from outside, and an answer from the bot', async () => {
    await POST(event({ type: 'bug', description: 'x', userId: '12' }).ev);
    await POST(event({ type: 'bug', description: 'x', userId: '12' }, { internal: true }).ev);
    expect(strapiSaves.map((s) => s.userId)).toEqual([null, '12']);
  });

  it('a member asks for an answer without naming an address', async () => {
    const { ev, eventFetch } = event({ type: 'bug', description: 'x', reply: true }, { uid: '12' });
    await POST(ev);
    expect(strapiSaves[0].userEmail).toBe('owner@account.example');
    expect(mails(eventFetch)[0].email).toBe('owner@account.example');
  });

  it('ten an hour from one place; the bot is not counted', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) statuses.push((await POST(event({ type: 'bug', description: 'x' }).ev)).status);
    expect(statuses.filter((s) => s === 200)).toHaveLength(10);
    expect(statuses[10]).toBe(429);
    expect((await POST(event({ type: 'bug', description: 'x' }, { internal: true }).ev)).status).toBe(200);
  });

  it('refuses a body no report has', async () => {
    expect((await POST(event({ type: 'bug', description: 'x'.repeat(70_000) }).ev)).status).toBe(413);
  });
});

describe('what happened on the page', () => {
  const context = {
    page: { route: '/(reg)/me' },
    events: [
      {
        ago: 4,
        kind: 'call',
        method: 'POST',
        path: '/api/action',
        status: 400,
        ms: 12,
        op: 'createMashaabim',
        fields: { name: 'missing', descrip: 'a secret someone wrote' },
        code: 'VALIDATION_FAILED',
        why: ['Missing required parameter: name'],
        body: 'dana@example.com'
      }
    ],
    cookies: 'jwt=1'
  };

  it('is cleaned again here, whatever the browser sent', async () => {
    await POST(event({ type: 'bug', description: 'x', context }).ev);
    const saved = JSON.stringify(strapiSaves[0].context);
    expect(saved).toContain('createMashaabim');
    for (const extra of ['dana', 'secret', 'cookies', 'jwt']) expect(saved).not.toContain(extra);
    expect(Date.parse(strapiSaves[0].contextUntil) - Date.now()).toBeGreaterThan(89 * 86_400_000);
  });

  it('is enough on its own: the report is named by what failed', async () => {
    const res = await POST(event({ type: 'bug', description: '', context }).ev);
    expect(res.status).toBe(200);
    expect(strapiSaves[0].description).toBe('createMashaabim 400 · VALIDATION_FAILED · Missing required parameter: name');
  });

  it('does not cost the report where the schema has no field for it yet', async () => {
    schemaHasContext = false;
    const res = await POST(event({ type: 'bug', description: 'words', context }).ev);
    expect(await res.json()).toEqual({ success: true, strapiId: 77 });
    expect(strapiSaves).toHaveLength(1);
    expect(strapiSaves[0].description).toBe('words');
  });
});
