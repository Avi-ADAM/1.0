/**
 * The number on the screen is the number that is sent and recorded: the giver picks
 * theirs or the rikma's, never something the screen worked out between them.
 */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { readable } from 'svelte/store';

vi.mock('$lib/translations', () => ({
  t: readable((key: string, p?: Record<string, unknown>) => (p ? `${key} ${Object.values(p).join('/')}` : key)),
  locale: readable('en'),
  isRtl: readable(false)
}));

import AgreedValue from './AgreedValue.svelte';
import AskChoice from './AskChoice.svelte';

const text = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ');
const numbers = (el: Element) => (text(el).match(/\d[\d,.]*/g) ?? []).map((n) => Number(n.replace(/,/g, '')));
const open = { kindOf: 'total', easy: 60, price: 40 };

describe('AskChoice', () => {
  it('starts on the giver’s own value and says it is more than the offer', async () => {
    const { container, getAllByRole } = render(AskChoice, { props: { open, sp: { myp: 100, kindOf: 'total' } } });
    const [mine, offer] = getAllByRole('radio') as HTMLInputElement[];
    expect([mine.checked, offer.checked]).toEqual([true, false]);
    expect(numbers(container)).toEqual([100, 60, 100]); // the two choices, then what is recorded
    expect(text(container)).toContain('lev.agreed.more');

    await fireEvent.click(offer);
    expect(numbers(container)).toEqual([100, 60, 60]);
    expect(text(container)).not.toContain('lev.agreed.more');
  });

  it('says a lower number is recorded as it is', () => {
    const { container } = render(AskChoice, { props: { open, sp: { myp: 30, kindOf: 'total' } } });
    expect(numbers(container).at(-1)).toBe(30);
    expect(text(container)).toContain('lev.agreed.less');
  });

  it('asks nothing when both named the same number, or the rikma named none', () => {
    const same = render(AskChoice, { props: { open, sp: { myp: 60, kindOf: 'total' } } });
    expect(same.queryAllByRole('radio')).toHaveLength(0);
    expect(numbers(same.container)).toEqual([60]);
    same.unmount();
    const none = render(AskChoice, { props: { open: { kindOf: 'total' }, sp: { myp: 50 } } });
    expect(none.queryAllByRole('radio')).toHaveLength(0);
    expect(numbers(none.container)).toEqual([50]);
    expect(text(none.container)).toContain('lev.agreed.noOffer');
  });
});

describe('AgreedValue', () => {
  it('shows the units beside the months, and one cycle of them all when it recurs', () => {
    const terms = { kindOf: 'monthly', price: 500, units: 5, start: '2026-01-01', end: '2028-01-01' };
    const whole = render(AgreedValue, { props: { terms } });
    expect(numbers(whole.container)).toEqual([60000, 500, 5, 24]);
    whole.unmount();
    const cycle = render(AgreedValue, { props: { terms, recurring: true } });
    expect(numbers(cycle.container)).toEqual([2500, 500, 5]);
    cycle.unmount();
  });

  it('names who offered what beside the one number, and only when they differ', () => {
    const terms = { kindOf: 'perUnit', price: 20, units: 4 };
    const { container, unmount } = render(AgreedValue, { props: { terms, asked: 30, offered: 20, giverName: 'Noa' } });
    expect(numbers(container)).toEqual([80, 20, 4, 30, 20]);
    expect(text(container)).toContain('lev.agreed.asked Noa');
    unmount();
    const same = render(AgreedValue, { props: { terms, asked: 20, offered: 20, giverName: 'Noa' } });
    expect(text(same.container)).not.toContain('lev.agreed.offered');
  });
});
