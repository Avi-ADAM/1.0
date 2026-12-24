/**
 * The split screen with a partner rikma in it (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md K4).
 *
 * A resource a partner rikma brought is recorded with `owner_project` and with
 * no person on it (`applyStandingStake`). The screen read
 * `users_permissions_user.data.id` on every resource, so it threw before a
 * single share was drawn, and nobody in the host rikma could propose a split.
 *
 * And what a press does when a transfer cannot be written: the split used to go
 * to the vote without it, telling the rikma what a member earned and paying
 * them nothing.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, waitFor, fireEvent } from '@testing-library/svelte';
import Whowhat from './whowhat.svelte';

const executeAction = vi.hoisted(() => vi.fn());
vi.mock('$lib/client/actionClient.js', () => ({ executeAction }));
const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock('svelte-sonner', () => ({ toast }));
vi.mock('$lib/translations', () => {
  const echo = (key: string, vars?: Record<string, unknown>) => (vars ? `${key} ${Object.values(vars).join(' ')}` : key);
  return {
    t: { subscribe: (fn: any) => (fn(echo), () => {}) },
    locale: { subscribe: (fn: any) => (fn('he'), () => {}) },
    isRtl: { subscribe: (fn: any) => (fn(true), () => {}) }
  };
});
vi.mock('$lib/translation/memberName', () => {
  const name = (u: any) => u?.username ?? u?.attributes?.username ?? '';
  return { nameOf: { subscribe: (fn: any) => (fn(name), () => {}) } };
});
vi.mock('$lib/money/context.svelte', () => ({ useFormatMoney: () => (n: number) => String(Math.round(n * 100) / 100) }));
vi.mock('$lib/celim/Spinner.svelte', async () => ({
  default: (await import('./open/__mocks__/Empty.svelte')).default
}));
vi.mock('$lib/components/revenue/SiteShareDecision.svelte', async () => ({
  default: (await import('./open/__mocks__/Empty.svelte')).default
}));

const user = (id: string, username: string) => ({ id, attributes: { username, profilePic: { data: null } } });
const by = (id: string) => ({ data: { id } });
const work = (id: string, total: number) => ({ attributes: { total, users_permissions_user: by(id) } });
const sale = (id: string, holder: string, amount: number) => ({
  id,
  attributes: { in: amount, splited: false, pending: false, holderStatus: 'self', tosplits: { data: [] }, users_permissions_user: by(holder) }
});
const partnerResource = (total: number) => ({
  attributes: {
    total,
    users_permissions_user: { data: null },
    owner_project: { data: { id: '77', attributes: { projectName: 'Site rikma' } } }
  }
});

const props = (over: Record<string, unknown> = {}) => ({
  users: [user('1', 'noa'), user('2', 'yossi')],
  fmiData: [work('1', 400), work('2', 200)],
  rikmashes: [partnerResource(400)],
  salee: [sale('11', '1', 1000)],
  allin: 1000,
  trili: [],
  restime: 'feh',
  ...over
});

/** The confirm button, once the amounts are known: before that it is closed. */
const confirmButton = (container: HTMLElement) =>
  waitFor(() => {
    const b = [...container.querySelectorAll('button')].find((x) => x.textContent?.includes('mission.whowhat.confirmSplit'));
    expect(b?.disabled).toBe(false);
    return b as HTMLButtonElement;
  });

beforeEach(() => {
  toast.error.mockReset();
  executeAction.mockReset();
  executeAction.mockResolvedValue({ success: true, data: { configured: false } });
  document.cookie = 'id=1';
});

describe('split screen with a partner rikma', () => {
  it('draws the shares when a resource belongs to a rikma and to no person', async () => {
    const { container } = render(Whowhat, props());
    // Two members and the rikma, which gets a card of its own with its share.
    await waitFor(() => expect(container.querySelectorAll('.ww-card').length).toBe(3));
    await waitFor(() => expect(container.querySelector('.ww-partner')!.textContent).toContain('shop.sp.receive 400'));
    expect(container.querySelector('.ww-partner')!.textContent).toContain('Site rikma');
  });

  /** Press "confirm the split" and hand back what was written, by action. */
  async function propose(over: Record<string, unknown> = {}) {
    let next = 100;
    executeAction.mockImplementation(async (key: string) => {
      if (key === 'createStakeTransfer') return { success: true, data: { halukaId: String(next++) } };
      if (key === 'createHaluka') return { success: true, data: { createHaluka: { data: { id: String(next++) } } } };
      if (key === 'createTosplit') return { success: true, data: { createTosplit: { data: { id: '900' } } } };
      return { success: true, data: { configured: false } };
    });
    const { container } = render(Whowhat, props(over));
    await fireEvent.click(await confirmButton(container));
    await waitFor(() => expect(executeAction.mock.calls.some(([k]) => k === 'createTosplit')).toBe(true));
    const of = (key: string) => executeAction.mock.calls.filter(([k]) => k === key).map(([, p]) => p);
    return { stake: of('createStakeTransfer'), member: of('createHaluka').map((p) => p.data), split: of('createTosplit')[0].data, of };
  }

  it('proposes a transfer to the rikma for its exact share, and the parts make up the whole revenue', async () => {
    const { stake, member, split } = await propose();
    expect(stake.every((x) => x.partnerId === '77' && x.senderId === '1')).toBe(true);
    expect(stake.reduce((s, x) => s + x.amount, 0)).toBeCloseTo(400, 2);
    expect(member).toHaveLength(1);
    expect(member[0]).toMatchObject({ usersend: '1', userrecive: '2', amount: 200 });
    // The rikma's leg is part of the split; what each member earned plus it is all of the 1000.
    expect(split.halukas).toEqual(['100', '101']);
    const earned = split.hervachti.reduce((s: number, h: any) => s + h.amount, 0);
    expect(earned + 400).toBeCloseTo(1000, 2);
  });

  it('a lone member with a partner rikma proposes, and does not approve it alone', async () => {
    const { stake, of } = await propose({ users: [user('1', 'noa')], fmiData: [work('1', 600)] });
    expect(stake).toHaveLength(1);
    expect(stake[0].amount).toBeCloseTo(400, 2);
    expect(of('approveHaluka')).toHaveLength(0);
  });

  it('proposes nothing when the rikma’s share could not be written', async () => {
    executeAction.mockImplementation(async (key: string) =>
      key === 'createStakeTransfer' ? { success: false, error: { message: 'x' } } : { success: true, data: { configured: false } }
    );
    const { container } = render(Whowhat, props());
    await fireEvent.click(await confirmButton(container));
    await waitFor(() => expect(executeAction.mock.calls.some(([k]) => k === 'createStakeTransfer')).toBe(true));
    await new Promise((r) => setTimeout(r, 20));
    expect(executeAction.mock.calls.some(([k]) => k === 'createTosplit' || k === 'createHaluka')).toBe(false);
  });
});

describe('a transfer that could not be written', () => {
  // noa holds all 1000: the rikma is owed 400, yossi 200 and dana 100.
  const four = () =>
    props({
      users: [user('1', 'noa'), user('2', 'yossi'), user('3', 'dana')],
      fmiData: [work('1', 300), work('2', 200), work('3', 100)]
    });
  const calls = (key: string) => executeAction.mock.calls.filter(([k]) => k === key).map(([, p]) => p);

  /** A server that refuses to write a transfer to `refuse.to`, and a split when `refuse.split`. */
  function server(refuse: { to?: string; split?: boolean }) {
    let next = 100;
    const failed = { success: false, error: { code: 'STRAPI_ERROR', message: 'x' } };
    executeAction.mockImplementation(async (key: string, p: any) => {
      if (key === 'createStakeTransfer') return { success: true, data: { halukaId: String(next++) } };
      if (key === 'createHaluka') {
        return p.data.userrecive === refuse.to ? failed : { success: true, data: { createHaluka: { data: { id: String(next++) } } } };
      }
      if (key === 'createTosplit') return refuse.split ? failed : { success: true, data: { createTosplit: { data: { id: '900' } } } };
      return { success: true, data: { configured: false } };
    });
  }

  it('stops before the split, says whose transfer failed, and opens the button again', async () => {
    server({ to: '3' });
    const { container } = render(Whowhat, four());
    await fireEvent.click(await confirmButton(container));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('mission.whowhat.transferFailed noa dana'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    await confirmButton(container);
    expect(calls('createHaluka').map((p) => p.data.userrecive)).toEqual(['2', '3']);
    expect(calls('createTosplit')).toHaveLength(0);
  });

  it('the next press writes only the missing transfer, and the split links each one once', async () => {
    const refuse: { to?: string } = { to: '3' };
    server(refuse);
    const { container } = render(Whowhat, four());
    await fireEvent.click(await confirmButton(container));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());

    refuse.to = undefined;
    await fireEvent.click(await confirmButton(container));
    await waitFor(() => expect(calls('createTosplit')).toHaveLength(1));
    // The rikma's leg and yossi's were written by the first press.
    expect(calls('createStakeTransfer')).toHaveLength(1);
    expect(calls('createHaluka').map((p) => p.data.userrecive)).toEqual(['2', '3', '3']);
    expect(calls('createTosplit')[0].data.halukas).toEqual(['100', '101', '102']);
  });

  it('stays closed when the split itself failed: it may have been written, and a second one would pay twice', async () => {
    server({ split: true });
    const { container } = render(Whowhat, four());
    await fireEvent.click(await confirmButton(container));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('mission.whowhat.errorCreatingSplit'));
    const b = [...container.querySelectorAll('button')].find((x) => x.textContent?.includes('mission.whowhat.confirmSplit'));
    expect(b?.disabled).toBe(true);
  });
});
