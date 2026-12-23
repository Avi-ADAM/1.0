import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { readable } from 'svelte/store';

/**
 * PLAN_VALUE_LEDGER V2ב on the card: a yes signs what the payment does to both
 * sides, so the card says both, and hands the signature the very sums it shows.
 */

const executeAction = vi.fn(async (..._args: any[]) => ({ success: true, data: {} }));
vi.mock('$lib/client/actionClient', () => ({ executeAction, actionErrorText: () => '' }));
vi.mock('svelte-sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('$lib/translations', () => ({
  t: readable((key: string, vars?: Record<string, unknown>) => (vars ? `${key} ${JSON.stringify(vars)}` : key)),
  isRtl: readable(true),
  locale: readable('he')
}));
vi.mock('./CardHeader.svelte', () => ({ default: () => {} }));

const Card = (await import('./StipendConfirmCard.svelte')).default;

const buble = {
  paymentId: '7', projectId: '3', amount: 1000, hours: 20, stipendRate: 50, missionNames: [], missions: [],
  funderId: '1', funderName: 'Dana', recipientId: '2',
  mode: 'equity', costShare: 1, equityMultiplier: 1.5, equityCredit: 1500, equityDebit: 1000
};
const props = { buble, onProj: () => {}, onUser: () => {}, onDone: () => {} };
const button = (c: HTMLElement, key: string) =>
  [...c.querySelectorAll('button')].find((b) => b.textContent?.includes(key)) as HTMLElement;
const sent = () => executeAction.mock.calls[0];

describe('StipendConfirmCard', () => {
  beforeEach(() => executeAction.mockClear());

  it('says both sides, and signs them', async () => {
    const { container } = render(Card, props);
    expect(container.textContent).toMatch(/equityRecipient .*1,000\.00/);
    expect(container.textContent).toMatch(/equityFunderOther .*Dana.*1,500\.00/);
    await fireEvent.click(button(container, 'stipend.confirm.action'));
    await waitFor(() => expect(executeAction).toHaveBeenCalled());
    expect(sent()[2]).toEqual({ shown: { funder: '1', recipient: '2', paid: 1000, credit: 1500, debit: 1000 } });
  });

  it('less arrived: shows and signs the numbers of what did', async () => {
    const { container } = render(Card, props);
    await fireEvent.click(button(container, 'stipend.confirm.notExactly'));
    await fireEvent.input(container.querySelector('input')!, { target: { value: '400' } });
    expect(container.textContent).toMatch(/equityFunderOther .*600\.00/);
    await fireEvent.click(button(container, 'stipend.confirm.sendCorrection'));
    await waitFor(() => expect(executeAction).toHaveBeenCalled());
    expect(sent()[1]).toMatchObject({ receivedAmount: 400 });
    expect(sent()[2]).toEqual({ shown: { funder: '1', recipient: '2', paid: 400, credit: 600, debit: 400 } });
  });
});
