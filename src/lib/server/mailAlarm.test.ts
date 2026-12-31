import { createServer, type AddressInfo } from 'node:net';
import nodemailer from 'nodemailer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const sendMail = vi.fn();
const reachTeam = vi.fn(async (_text: string) => true);
vi.mock('$app/env', () => ({ dev: false, building: false, browser: false }));
vi.mock('$env/dynamic/private', () => ({ env: { ZOHO: 'secret' } }));
vi.mock('$lib/server/report/telegram', () => ({ reachTeam: (text: string) => reachTeam(text) }));

import { forgetMailFailures, kindOf, mailFailed, reasonOf } from './mailAlarm';
import { sendMailSafe } from './mailer.js';

const BLOCKED =
  '550 5.4.6 Unusual sending activity detected. <a href=https://www.zoho.com/mail/help/usage-policy.html target=_blank>Learn more.</a> To unblock <a href=https://mail.zoho.com/UnblockMe target=_blank>Click here.</a>';
const HOUR = 60 * 60_000;

/** What the real mail library throws when a server answers `rcpt` to the recipient and `end` to the message. */
async function refusedBy(rcpt: string, end: string): Promise<unknown> {
  const server = createServer((s) => {
    let inBody = false;
    s.on('error', () => {});
    s.write('220 test\r\n');
    s.on('data', (d) => {
      for (const line of String(d).split('\r\n')) {
        if (inBody) {
          if (line === '.') { inBody = false; s.write(`${end}\r\n`); }
        } else if (/^(EHLO|HELO|MAIL|RSET)/i.test(line)) s.write('250 ok\r\n');
        else if (/^RCPT/i.test(line)) s.write(`${rcpt}\r\n`);
        else if (/^DATA/i.test(line)) { inBody = true; s.write('354 go\r\n'); }
        else if (/^QUIT/i.test(line)) s.end('221 bye\r\n');
      }
    });
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const transport = nodemailer.createTransport({ host: '127.0.0.1', port: (server.address() as AddressInfo).port, secure: false, ignoreTLS: true });
  try {
    await transport.sendMail({ from: 'site@example.com', to: 'dana@example.com', subject: 'x', text: 'x' });
  } catch (e) {
    return e;
  } finally {
    transport.close();
    server.close();
  }
  throw new Error('the mail was accepted');
}

beforeEach(() => {
  forgetMailFailures();
  reachTeam.mockClear();
  sendMail.mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('a mail that did not leave', () => {
  it('is told apart by what the real library throws', async () => {
    expect(kindOf(await refusedBy('250 ok', BLOCKED))).toBe('blocked');
    expect(kindOf(await refusedBy('250 ok', '554 5.7.1 refused'))).toBe('unsent');
    const noSuchPerson = await refusedBy('550 5.1.1 <dana@example.com> no such user', '250 ok');
    expect(kindOf(noSuchPerson)).toBe('address');
    expect(reasonOf(noSuchPerson)).not.toContain('dana');
    expect(kindOf('ZOHO not configured')).toBe('unsent');
    expect(kindOf(undefined)).toBe('unsent');
  });

  it('is told at once, then once a day with how many failed meanwhile', async () => {
    const tell = vi.fn(async (_text: string) => true);
    for (const h of [0, 1, 5, 23]) await mailFailed(new Error(BLOCKED), tell, h * HOUR);
    expect(tell).toHaveBeenCalledTimes(1);
    expect(tell.mock.calls[0][0]).toContain('https://mail.zoho.com/UnblockMe');
    expect(tell.mock.calls[0][0]).not.toMatch(/<a |href/);
    await mailFailed(new Error(BLOCKED), tell, 25 * HOUR);
    expect(tell).toHaveBeenCalledTimes(2);
    expect(tell.mock.calls[1][0]).toContain('נכשלו 4');
  });

  it('a refused address or a lost connection does not hide a block', async () => {
    const tell = vi.fn(async (_text: string) => true);
    await mailFailed(Object.assign(new Error('no such user'), { code: 'EENVELOPE', rejected: ['a@b.c'] }), tell, 0);
    await mailFailed(Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' }), tell, 1);
    await mailFailed(new Error(BLOCKED), tell, 2);
    expect(tell).toHaveBeenCalledTimes(3);
  });

  it('is told by the next failure when Telegram did not take the line', async () => {
    const tell = vi.fn(async (_text: string) => true);
    tell.mockResolvedValueOnce(false);
    await mailFailed(new Error(BLOCKED), tell, 0);
    await mailFailed(new Error(BLOCKED), tell, 1);
    await mailFailed(new Error(BLOCKED), tell, 2);
    expect(tell).toHaveBeenCalledTimes(2);
    expect(tell.mock.calls[1][0]).toContain('נכשלו 2');
  });

  it('reaches the team from sendMailSafe', async () => {
    vi.spyOn(nodemailer, 'createTransport').mockReturnValue({ sendMail } as never);
    sendMail.mockRejectedValue(new Error(BLOCKED));
    expect((await sendMailSafe({ to: 'dana@example.com', subject: 'secret words' })).ok).toBe(false);
    expect(reachTeam).toHaveBeenCalledTimes(1);
    expect(reachTeam.mock.calls[0][0]).not.toMatch(/dana|secret words/);

    forgetMailFailures();
    sendMail.mockResolvedValue({});
    expect((await sendMailSafe({ to: 'dana@example.com' })).ok).toBe(true);
    expect(reachTeam).toHaveBeenCalledTimes(1);
  });
});
