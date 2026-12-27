import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { readable } from 'svelte/store';

vi.mock('$app/navigation', () => ({ goto: vi.fn(), beforeNavigate: vi.fn() }));
vi.mock('$app/state', () => ({
  page: { params: {}, data: {}, route: { id: '/(reg)/me' }, url: new URL('https://www.1lev1.com/me?secret=1') }
}));
vi.mock('$lib/translations', () => ({
  t: readable((key: string, vars?: Record<string, unknown>) => (vars ? `${key}:${Object.values(vars).join(',')}` : key)),
  locale: readable('he'),
  isRtl: readable(true)
}));
// The bot's panel slides; cut short by the end of a test, the slide is an unhandled rejection.
vi.mock('svelte/transition', async (original) => ({ ...(await original<object>()), fly: () => ({ duration: 0 }) }));
const { toast } = vi.hoisted(() => ({ toast: { error: vi.fn() } }));
vi.mock('svelte-sonner', () => ({ toast }));

import { closeReport, openReport, report, troubleHappened, troubleSeen } from '$lib/report/state.svelte';
import { forget, keepError, keepPage } from '$lib/report/trail';
import { showActionError } from '$lib/report/showActionError';
import ReportHost from './ReportHost.svelte';
import Bot from '$lib/components/bot/Bot.svelte';
import ReportsList from '../../../routes/(reg)/reports/+page.svelte';
import ReportPage from '../../../routes/(reg)/reports/[id]/+page.svelte';

let answer: { ok: boolean; status: number; json: () => Promise<unknown> };
let sent: { url: string; body: any }[];

beforeEach(() => {
  forget();
  closeReport();
  troubleSeen();
  toast.error.mockReset();
  sent = [];
  answer = { ok: true, status: 200, json: async () => ({ success: true, strapiId: 41 }) };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      sent.push({ url, body: JSON.parse(String(init?.body ?? 'null')) });
      return answer;
    })
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('the report window', () => {
  it('sends what it shows, and gives the number', async () => {
    keepPage('/(reg)/me');
    keepError(new TypeError('Cannot read properties of null'));
    const view = render(ReportHost, { signedIn: true });
    openReport('bug');
    const dialog = await waitFor(() => {
      const d = view.container.querySelector('dialog') as HTMLDialogElement;
      expect(d.open).toBe(true);
      return d;
    });
    expect(dialog.querySelector('ol')?.textContent).toContain('TypeError: Cannot read properties of null');

    await fireEvent.submit(dialog.querySelector('form')!);
    await waitFor(() => expect(dialog.textContent).toContain('report.dialog.sentNumber:41'));
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toBe('/api/report');
    expect(sent[0].body).toMatchObject({ type: 'bug', page: '/me', reply: false });
    expect(sent[0].body.context.events.map((e: any) => e.kind)).toEqual(['page', 'error']);
    // An address's query is never part of it.
    expect(JSON.stringify(sent[0].body)).not.toContain('secret');
  });

  it('attaches nothing when it was turned off, and then asks for words', async () => {
    const view = render(ReportHost, { signedIn: false });
    openReport('bug');
    const form = await waitFor(() => {
      const f = view.container.querySelector('form');
      expect(f).not.toBeNull();
      return f!;
    });
    await fireEvent.click(form.querySelector('input[type=checkbox]')!);
    await fireEvent.submit(form);
    expect(sent).toHaveLength(0);
    expect(form.querySelector('[role=alert]')?.textContent).toBe('report.dialog.needWords');

    await fireEvent.input(form.querySelector('textarea')!, { target: { value: 'the button' } });
    await fireEvent.submit(form);
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body.description).toBe('the button');
    expect(sent[0].body.context).toBeUndefined();
  });

  it('keeps what was written when it could not be sent', async () => {
    answer = { ok: false, status: 429, json: async () => ({}) };
    const view = render(ReportHost, {});
    openReport('idea');
    const area = await waitFor(() => {
      const a = view.container.querySelector('textarea');
      expect(a).not.toBeNull();
      return a!;
    });
    await fireEvent.input(area, { target: { value: 'an idea' } });
    await fireEvent.submit(view.container.querySelector('form')!);
    await waitFor(() => expect(view.container.querySelector('[role=alert]')?.textContent).toBe('report.dialog.tooMany'));
    expect(area.value).toBe('an idea');
  });
});

describe('the bot', () => {
  it('says from outside that help is there, and that something failed until it is opened', async () => {
    const view = render(Bot, { data: { uid: null } });
    const mark = () => view.container.querySelector('.mark')?.textContent?.trim();
    expect(mark()).toBe('?');
    troubleHappened();
    flushSync();
    expect(mark()).toBe('!');

    await fireEvent.click(view.container.querySelector('button')!);
    expect(mark()).toBe('?');
    const bug = [...view.container.querySelectorAll('button')].find((b) => b.textContent?.includes('report.bot.bug'));
    await fireEvent.click(bug!);
    expect(report.open).toBe('bug');
  });
});

describe('the message about an action that failed', () => {
  it('names the field, stays, and leads to a report', () => {
    showActionError({ code: 'VALIDATION_FAILED', message: 'Parameter validation failed', details: ['Missing required parameter: name'] });
    const [message, options] = toast.error.mock.calls[0];
    expect(message).toBe('report.error.missing:report.fields.name');
    expect(options.duration).toBe(Number.POSITIVE_INFINITY);
    options.action.onClick();
    expect(report.open).toBe('bug');
  });

  it('goes away by itself where there is nothing to report', () => {
    showActionError({ code: 'NETWORK_ERROR', message: 'Failed to fetch' });
    const [, options] = toast.error.mock.calls[0];
    expect(options.duration).toBeLessThan(60_000);
    expect(options.action).toBeUndefined();
  });
});

describe('the page of whoever handles reports', () => {
  const row = { id: '7', type: 'bug', status: 'new', text: 'the button does nothing', page: '/me', at: '2026-12-25T15:20:00Z' };

  it('lists, and shows both sides of what happened', () => {
    const list = render(ReportsList, { data: { cases: [{ id: '4', name: 'A chair', reason: 'spam', status: 'new', outcome: null, held: true, at: '2026-12-27T10:00:00Z' }], reports: [row] } } as any);
    expect(list.container.querySelector('a[href="/reports/7"]')?.textContent).toContain('the button does nothing');

    const one = render(ReportPage, {
      data: {
        report: { ...row, lang: 'he', userId: '12', email: '', until: '2027-03-25T00:00:00Z' },
        context: {
          v: 1,
          page: { route: '/(reg)/me' },
          env: { build: 'b1' },
          events: [{ ago: 3, kind: 'call', method: 'POST', path: '/api/action', status: 400, ms: 9, op: 'createMashaabim', why: ['Missing required parameter: name'] }],
          server: [{ time: '2026-12-25T15:20:37Z', level: 'error', msg: 'Action execution failed', reqId: 'req-12345678', code: 'VALIDATION_FAILED' }]
        }
      }
    } as any);
    expect(one.container.textContent).toContain('Missing required parameter: name');
    expect(one.container.textContent).toContain('Action execution failed');
  });
});
