import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { readable } from 'svelte/store';

vi.mock('$app/navigation', () => ({ goto: vi.fn(), beforeNavigate: vi.fn() }));
vi.mock('$app/forms', () => ({ enhance: () => ({}) }));
vi.mock('$app/state', () => ({ page: { params: {}, data: {}, route: { id: '/(regandnon)/gift' }, url: new URL('https://www.1lev1.com/gift?x=1') } }));
vi.mock('$lib/translations', () => ({
  t: readable((key: string, vars?: Record<string, unknown>) => (vars ? `${key}:${Object.values(vars).join(',')}` : key)),
  locale: readable('he'),
  isRtl: readable(true)
}));

import { closeReport, openReport, report, stopPicking } from '$lib/report/state.svelte';
import { startContentReport, targetsOnPage } from '$lib/report/onPage';
import ReportHost from './ReportHost.svelte';
// ReportHost fetches these two when they are opened. The first fetch brings the icon set with it, longer
// than `waitFor` waits, so they are here before the tests begin.
import './ReportDialog.svelte';
import './ReportPicker.svelte';
import CasePage from '../../../routes/(reg)/reports/content/[id]/+page.svelte';
import NotePage from '../../../routes/(reg)/content-notes/[id]/+page.svelte';

let sent: { url: string; body: any }[];
const opened = vi.fn();

function cards(html: string) {
  const el = document.createElement('div');
  el.innerHTML = html;
  el.addEventListener('click', opened);
  document.body.append(el);
  return el;
}
const TWO = `<ul><li data-report="matanot:5"><a href="#"><h3>A chair</h3></a></li><li data-report="matanot:6"><h3>A table</h3></li></ul>`;

beforeEach(() => {
  opened.mockReset();
  closeReport();
  stopPicking();
  report.picked = null;
  sent = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      sent.push({ url, body: JSON.parse(String(init?.body)) });
      return { ok: true, status: 200, json: async () => ({ success: true, id: '41' }) };
    })
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

const dialogOf = (view: { container: HTMLElement }) =>
  waitFor(() => {
    const d = view.container.querySelector('dialog') as HTMLDialogElement;
    expect(d?.querySelector('form')).toBeTruthy();
    return d;
  });

describe('a report about content', () => {
  it('is pointed at, without opening what was pressed, and sent', async () => {
    const page = cards(TWO);
    const view = render(ReportHost, { signedIn: true, contentReports: true });
    startContentReport();
    await waitFor(() => expect(document.documentElement.classList.contains('report-picking')).toBe(true));

    await fireEvent.click(document.body);
    expect(report.picking).toBe(true);
    await fireEvent.click(page.querySelector('h3')!);
    expect(opened).not.toHaveBeenCalled();
    expect(report.picked).toMatchObject({ type: 'matanot', id: '5', name: 'A chair' });

    const dialog = await dialogOf(view);
    expect(document.documentElement.classList.contains('report-picking')).toBe(false);
    expect(dialog.textContent).toContain('A chair');
    expect(dialog.querySelector('#report-title')?.textContent?.trim()).toBe('report.content.title');
    await fireEvent.submit(dialog.querySelector('form')!);
    await waitFor(() => expect(dialog.querySelector('[role=alert]')?.textContent).toContain('report.content.needReason'));
    await fireEvent.click(dialog.querySelector('input[value=spam]')!);
    await fireEvent.submit(dialog.querySelector('form')!);
    await waitFor(() => expect(dialog.textContent).toContain('report.dialog.sentNumber:41'));
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ url: '/api/report/content', body: { type: 'matanot', id: '5', reason: 'spam', page: '/gift', reply: false } });
  });

  it('can be chosen from the list, or described when it is not there', async () => {
    cards(TWO + TWO);
    expect(targetsOnPage()).toHaveLength(2);
    const view = render(ReportHost, { contentReports: true });
    openReport('content');
    const dialog = await dialogOf(view);
    expect(dialog.querySelectorAll('input[name=report-item]')).toHaveLength(3);
    await fireEvent.click(dialog.querySelector('input[value=elsewhere]')!);
    await fireEvent.click(dialog.querySelector('input[value=other]')!);
    await fireEvent.submit(dialog.querySelector('form')!);
    await waitFor(() => expect(dialog.querySelector('[role=alert]')?.textContent).toContain('report.content.needWords'));
    await fireEvent.input(dialog.querySelector('textarea')!, { target: { value: 'the banner' } });
    await fireEvent.submit(dialog.querySelector('form')!);
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body.type).toBeUndefined();
    expect(sent[0].body.words).toBe('the banner');
  });

  it('starts with the thing, on a page that is about one', () => {
    cards(`<main data-report="user:7" data-report-whole data-report-name="Dana"></main>`);
    startContentReport();
    expect(report.open).toBe('content');
    expect(report.picked).toMatchObject({ type: 'user', id: '7', name: 'Dana' });
  });

  it('is not offered while it is switched off', async () => {
    const view = render(ReportHost, { signedIn: true });
    openReport('content');
    await waitFor(() => expect(view.container.querySelector('dialog .choices')).toBeTruthy());
    expect(view.container.textContent).not.toContain('report.bot.content');
  });
});

describe('the pages of a report', () => {
  const one = {
    id: '4', type: 'matanot', page: '/gift/5', copy: { name: 'A chair', text: 'words', image: '', at: '2026-12-27T10:00:00Z' }, status: 'new', outcome: null,
    held: false, heldUntil: '', answerUntil: '', canHide: true, canKeepHidden: false, canTalk: true, log: [{ at: '2026-12-27T10:00:00Z', by: 'clock', did: 'holdEnded' }]
  };
  const reports = [{ id: '4', reason: 'spam', words: 'see', inImage: false, by: '12', at: '2026-12-27T10:00:00Z', changed: '' }];

  it('offer the decisions that are possible, and none about your own', () => {
    const view = render(CasePage, { data: { mayAct: true, report: one, reports } as any, form: null });
    expect([...view.container.querySelectorAll('button[name=did]')].map((b) => (b as HTMLButtonElement).value)).toEqual(['talk', 'hold', 'fine', 'changed']);
    const own = render(CasePage, { data: { mayAct: false, report: one, reports } as any, form: null });
    expect(own.container.querySelector('form')).toBeNull();
  });

  it('let whoever wrote it answer', () => {
    const note = { id: '4', name: 'A chair', text: 'words', type: 'matanot', page: '/gift/5', reason: 'spam', status: 'talking', outcome: null, held: false, heldUntil: '', answerUntil: '2027-01-03T10:00:00Z', mayAnswer: true, talk: [{ at: '2026-12-27T10:00:00Z', words: 'please change', mine: false }] };
    const view = render(NotePage, { data: { note } as any, form: null });
    expect(view.container.querySelector('blockquote')?.textContent).toContain('please change');
    expect(view.container.querySelector('textarea[name=words]')).toBeTruthy();
    const checked = render(NotePage, { data: { note: { ...note, status: 'new', held: true, checked: 'threat', talk: [] } } as any, form: null });
    expect(checked.container.textContent).toContain('contentNote.state.checked');
    expect(checked.container.textContent).toContain('report.content.found.threat');
    const over = render(NotePage, { data: { note: { ...note, status: 'closed', outcome: 'fine', mayAnswer: false } } as any, form: null });
    expect(over.container.querySelector('form')).toBeNull();
  });
});
