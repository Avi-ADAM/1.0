/**
 * The partner rikma's side of a split (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §1.3, K4):
 * the money waits until a member takes it on, only the holder answers for it, and
 * a confirmed receipt that is missing from the books can be recorded again.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import StakeShares from './StakeShares.svelte';

const executeAction = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }));
vi.mock('$lib/client/actionClient', () => ({ executeAction }));
vi.mock('svelte-sonner', () => ({ toast }));
vi.mock('$lib/realtime/bus.svelte', () => ({ useRealtime: () => {} }));
vi.mock('$lib/translations', () => {
  const echo = (key: string, vars?: Record<string, unknown>) => (vars ? `${key} ${Object.values(vars).join(' ')}` : key);
  return {
    t: { subscribe: (fn: any) => (fn(echo), () => {}) },
    locale: { subscribe: (fn: any) => (fn('en'), () => {}) }
  };
});
vi.mock('$lib/translation/memberName', () => ({
  nameOf: { subscribe: (fn: any) => (fn((u: any) => u?.username ?? ''), () => {}) }
}));

const person = (userId: string, username: string) => ({ userId, username });
const share = (over: Record<string, unknown> = {}) => ({
  key: '77:900:',
  tosplitId: '900',
  host: { id: '5', name: 'Host' },
  partner: { id: '77', name: 'Site' },
  currency: 'ILS',
  amount: 400,
  holder: null,
  iHold: false,
  canRelease: false,
  legs: [{ halukaId: '100', amount: 400, giver: person('1', 'noa'), status: 'due', view: null }],
  ...over
});
const mine = (leg: Record<string, unknown>, over: Record<string, unknown> = {}) =>
  share({
    holder: person('9', 'dana'),
    iHold: true,
    legs: [{ halukaId: '100', amount: 400, giver: person('1', 'noa'), status: 'due', view: null, ...leg }],
    ...over
  });

let shares: unknown[] = [];
let answer: Record<string, unknown> = {};
beforeEach(() => {
  vi.clearAllMocks();
  answer = {};
  executeAction.mockImplementation(async (key: string) =>
    key === 'getStakeIncome' ? { success: true, data: { shares } } : { success: true, data: answer }
  );
});

const mount = async (list: unknown[]) => {
  shares = list;
  const r = render(StakeShares, { projectId: '77' });
  await waitFor(() => expect(executeAction).toHaveBeenCalledWith('getStakeIncome', { projectId: '77' }, expect.anything()));
  return r;
};
const sent = (key: string) => executeAction.mock.calls.filter(([k]) => k === key).map(([, p]) => p);

describe('StakeShares', () => {
  it('draws nothing when no share is open', async () => {
    const { container } = await mount([]);
    expect(container.querySelector('section')).toBeNull();
  });

  it('a waiting share offers one thing: to hold the money', async () => {
    const { findByText } = await mount([share()]);
    await fireEvent.click(await findByText('stake.shares.hold'));
    await waitFor(() => expect(sent('holdStakeTransfer')).toEqual([{ projectId: '77', tosplitId: '900' }]));
    expect(toast.success).toHaveBeenCalledWith('stake.shares.heldToast');
  });

  it('a share someone else holds names them and has no buttons', async () => {
    const { findByText, container } = await mount([share({ holder: person('9', 'dana') })]);
    await findByText('stake.shares.heldBy dana');
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });

  it('the holder can step back while nothing was sent', async () => {
    const { findByText } = await mount([mine({}, { canRelease: true })]);
    await fireEvent.click(await findByText('stake.shares.release'));
    await waitFor(() => expect(sent('holdStakeTransfer')).toEqual([{ projectId: '77', tosplitId: '900', release: true }]));
  });

  it('the holder confirms what arrived, and hears that it was recorded', async () => {
    answer = { stakeIncome: { saleId: '55' }, view: { status: 'settled' } };
    const view = { role: 'receiver', status: 'sent', acts: ['receivedFull'], amount: 400, sentAmount: 400, receivedAmount: 0 };
    const { container } = await mount([mine({ status: 'sent', view })]);
    const button = await waitFor(() => {
      const b = container.querySelector('button');
      expect(b).toBeTruthy();
      return b as HTMLButtonElement;
    });
    await fireEvent.click(button);
    await waitFor(() => expect(sent('confirmStakeIncome')).toEqual([{ halukaId: '100', act: 'receivedFull' }]));
    expect(toast.success).toHaveBeenCalledWith('stake.shares.recordedToast');
  });

  it('money received and missing from the books is recorded with one press, and says so when it fails again', async () => {
    const { findByText } = await mount([mine({ status: 'settled' })]);
    await fireEvent.click(await findByText('stake.shares.record'));
    await waitFor(() => expect(sent('confirmStakeIncome')).toEqual([{ halukaId: '100' }]));
    expect(toast.warning).toHaveBeenCalledWith('stake.shares.notRecordedToast');
  });

  it('says why the server would not let someone hold it', async () => {
    executeAction.mockImplementation(async (key: string) =>
      key === 'getStakeIncome'
        ? { success: true, data: { shares } }
        : { success: false, error: { message: 'stake.errors.held' } }
    );
    const { findByText } = await mount([share()]);
    await fireEvent.click(await findByText('stake.shares.hold'));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('stake.errors.held'));
  });
});
