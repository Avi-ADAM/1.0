import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { readable } from 'svelte/store';
import { tick } from 'svelte';
import en from '$lib/translations/en/timeline.json';
import { fixture } from './fixture';

const { executeAction, invalidate, warning } = vi.hoisted(() => ({
  executeAction: vi.fn(),
  invalidate: vi.fn(async () => {}),
  warning: vi.fn()
}));
vi.mock('$lib/client/actionClient', () => ({ executeAction }));
vi.mock('$app/navigation', () => ({ invalidate }));
vi.mock('svelte-sonner', () => ({ toast: { warning } }));
vi.mock('$lib/realtime/typing.svelte', () => ({
  ForumTyping: class {
    names = [];
    start = () => () => {};
    ping() {}
    stopped() {}
  }
}));
vi.mock('$lib/translations', () => {
  const look = (key: string, params: Record<string, unknown> = {}) => {
    if (!key.startsWith('timeline.')) return key;
    const value = key.slice(9).split('.').reduce((n: any, p) => n?.[p], en);
    if (typeof value !== 'string') throw new Error(`no such key: ${key}`);
    return value.replace(/\{\{(\w+)\}\}/g, (_, n) => String(params[n]));
  };
  return { t: readable(look), locale: readable('en'), isRtl: readable(false) };
});

import TimelineThread from './TimelineThread.svelte';

const props = { forumId: '100', projectId: '7', subjectId: 'bm-4', uid: '1', timeline: fixture };
const show = (over = {}) => render(TimelineThread, { props: { ...props, ...over } });
const box = (c: HTMLElement) => c.querySelector('textarea')!;
const write = async (c: HTMLElement, text: string) => {
  await fireEvent.input(box(c), { target: { value: text } });
  await fireEvent.submit(c.querySelector('form')!);
};

beforeEach(() => {
  vi.clearAllMocks();
  executeAction.mockResolvedValue({ success: true, data: {} });
});

describe('a mission’s conversation with its story', () => {
  it('draws every kind of card, and a member’s words as text', async () => {
    const { container, getByText } = show();
    // The long quiet start of the story is one line until it is opened.
    await fireEvent.click(getByText(/^Updates: 6 · March 1/).closest('button')!);
    for (const title of Object.values(en.card).filter((t) => ![en.card.finished, en.card.edit].includes(t))) {
      expect(container.textContent).toContain(title);
    }
    expect(getByText('Draw the beds, then plant')).toBeTruthy();
    expect(getByText('<b>Sent the hours</b>')).toBeTruthy();
    expect(container.querySelector('article b')).toBeNull();
  });

  it('puts what waits for the reader on top, nearest deadline first, each linking to its vote', async () => {
    const { container, getByText } = show();
    const pinned = container.querySelector('section')!;
    expect([...pinned.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(['/moach/7/votes/decision/8']);
    await fireEvent.click(getByText('1 more'));
    expect([...pinned.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
      '/moach/7/votes/decision/8',
      '/moach/7/votes/fini/7'
    ]);
  });

  it('hides the cards, not the messages', async () => {
    const { container, getByLabelText, getByText } = show();
    await fireEvent.click(getByLabelText(en.onlyMessages));
    expect(container.querySelector('ol')!.textContent).not.toContain(en.card.hours);
    expect(getByText('Looking at it now')).toBeTruthy();
  });

  it('sends to the opened conversation, and to a candidate’s only when asked to — saying they read it', async () => {
    const { container, getByText } = show();
    await write(container, ' hello ');
    expect(executeAction.mock.calls[0].slice(0, 2)).toEqual(['createChatMessage', { forumId: '100', message: 'hello' }]);
    expect(container.textContent).not.toContain('reads this conversation too');

    await fireEvent.click(getByText(en.reply));
    expect(getByText('Omer reads this conversation too')).toBeTruthy();
    await write(container, 'and you');
    expect(executeAction.mock.calls[1][1]).toEqual({ forumId: '101', message: 'and you' });

    await fireEvent.click(getByText(en.backHere));
    await write(container, 'us again');
    expect(executeAction.mock.calls[2][1]).toEqual({ forumId: '100', message: 'us again' });
  });

  it('gives the words back when they could not be sent', async () => {
    executeAction.mockResolvedValue({ success: false, error: { code: 'x', message: 'x' } });
    const { container } = show();
    await write(container, 'keep me');
    await waitFor(() => expect(box(container).value).toBe('keep me'));
    expect(warning).toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('reads the earlier page through the cursor, and keeps it when a fresh page arrives', async () => {
    const first = fixture.messages[0];
    const page = { ...fixture, messages: fixture.messages.slice(1), nextBefore: 'c|2' };
    executeAction.mockResolvedValue({ success: true, data: { messages: [first], nextBefore: null } });
    const { container, getByText, rerender } = show({ timeline: page });
    expect(container.textContent).not.toContain('Good luck!');

    await fireEvent.click(getByText(en.earlier));
    await waitFor(() => expect(container.textContent).toContain('Good luck!'));
    expect(executeAction.mock.calls[0][1]).toEqual({
      projectId: '7', kind: 'mission', id: 'bm-4', before: 'c|2', forumIds: ['100', '101']
    });

    await rerender({ timeline: { ...page } });
    await tick();
    expect(container.textContent).toContain('Good luck!');
  });
});
