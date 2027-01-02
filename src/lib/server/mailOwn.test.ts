import { createHmac } from 'node:crypto';
import nodemailer from 'nodemailer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted((): Record<string, string | undefined> => ({}));
const reachTeam = vi.hoisted(() => vi.fn(async (_text: string) => true));
vi.mock('$env/dynamic/private', () => ({ env }));
vi.mock('$app/env', () => ({ dev: false, building: false, browser: false }));
vi.mock('$lib/server/report/telegram', () => ({ reachTeam }));

import { bounceKind, forgetMailFailures } from './mailAlarm';
import { POST } from '../../routes/api/mail/bounce/+server';

const zoho = vi.fn();
const own = vi.fn();
vi.spyOn(nodemailer, 'createTransport').mockImplementation(
  (o: any) => ({ sendMail: o.host === 'stalwart' ? own : zoho }) as never
);
const DOWN = Object.assign(new Error('connect ECONNREFUSED'), { code: 'ESOCKET', command: 'CONN' });

let sendMailSafe: typeof import('./mailer.js').sendMailSafe;
beforeEach(async () => {
  vi.resetModules();
  for (const k of Object.keys(env)) delete env[k];
  Object.assign(env, { ZOHO: 'z', MAIL_OWN_PASS: 'p', MAIL_QUEUE: 'off' });
  for (const f of [zoho, own]) f.mockReset().mockResolvedValue({});
  reachTeam.mockClear();
  forgetMailFailures();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  ({ sendMailSafe } = await import('./mailer.js'));
});

const went = async (how: string | undefined, urgent: boolean) => {
  env.MAIL_OWN = how;
  await sendMailSafe({ to: 'dana@example.com', urgent });
  return [own.mock.calls.length, zoho.mock.calls.length];
};

describe('who carries a mail', () => {
  it.each([undefined, 'off', 'yes'])('Zoho does when MAIL_OWN is %s', async (how) => {
    expect(await went(how, false)).toEqual([0, 1]);
  });
  it('notices: ours, except for one somebody waits for', async () => {
    expect(await went('notices', false)).toEqual([1, 0]);
    expect(await went('notices', true)).toEqual([1, 1]);
  });
  it('all: ours, from notifications@, and what bounces goes to our own account', async () => {
    expect(await went('all', true)).toEqual([1, 0]);
    expect(own.mock.calls[0][0]).toMatchObject({
      from: 'notifications@1lev1.com',
      envelope: { from: 'bounce@mail.1lev1.com', to: 'dana@example.com' }
    });
  });
  it('without the password it stays with Zoho', async () => {
    delete env.MAIL_OWN_PASS;
    expect(await went('all', false)).toEqual([0, 1]);
  });
  it('goes by Zoho when ours is down, and the team is told', async () => {
    own.mockRejectedValue(DOWN);
    expect(await went('all', false)).toEqual([1, 1]);
    await vi.waitFor(() => expect(reachTeam).toHaveBeenCalledTimes(1));
    expect(reachTeam.mock.calls[0][0]).toContain('Zoho');
  });
  it('is never sent twice when the letter may already be with ours', async () => {
    own.mockRejectedValue(Object.assign(new Error('timeout'), { code: 'ETIMEDOUT', command: 'DATA' }));
    expect(await went('all', false)).toEqual([1, 0]);
  });
});

describe('/api/mail/bounce', () => {
  const event = (details: string) =>
    JSON.stringify({ events: [{ type: 'delivery.dsn-perm-fail', data: { to: 'dana@example.com', details } }] });
  const post = (body: string, signature?: string) =>
    POST({
      request: new Request('http://x/api/mail/bounce', {
        method: 'POST', body, headers: signature ? { 'x-signature': signature } : {}
      })
    } as never) as Promise<Response>;
  const sign = (body: string, key = 'k') => createHmac('sha256', key).update(body).digest('base64');

  it('hears only what is signed with the key', async () => {
    const body = event('x');
    expect((await post(body, createHmac('sha256', '').update(body).digest('base64'))).status).toBe(403); // no key set
    env.MAIL_HOOK_KEY = 'k';
    expect((await post(body)).status).toBe(403);
    expect((await post(body, sign(body, 'other'))).status).toBe(403);
    expect((await post(body + ' ', sign(body))).status).toBe(403);
    expect(reachTeam).not.toHaveBeenCalled();
  });
  it('tells the team why, and never whom', async () => {
    env.MAIL_HOOK_KEY = 'k';
    const body = event('550 5.7.1 <dana@example.com> our system has detected spam');
    expect(await (await post(body, sign(body))).json()).toEqual({ heard: 1 });
    expect(reachTeam).toHaveBeenCalledTimes(1);
    expect(reachTeam.mock.calls[0][0]).toContain('5.7.1');
    expect(reachTeam.mock.calls[0][0]).not.toContain('dana');
  });
  it('knows a wrong address from a refusal of ours', () => {
    expect(bounceKind({ details: '550-5.1.1 The email account that you tried to reach does not exist' })).toBe('address');
    expect(bounceKind({ details: 'DNS lookup failed: no MX record found.' })).toBe('address');
    expect(bounceKind({ details: '550 5.7.1 Unfortunately, messages from [1.2.3.4] weren\'t sent' })).toBe('refused');
    expect(bounceKind({})).toBe('refused');
  });
});
