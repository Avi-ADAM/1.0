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
 *
 * And the money itself: the split divides the sales it sends and no other, by
 * what earlier splits covered (docs/inprogress/PLAN_COVER_THEN_SURPLUS.md §7.1),
 * from the books as they are when the button is pressed.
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

describe('the money a split divides', () => {
  const calls = (key: string) => executeAction.mock.calls.filter(([k]) => k === key).map(([, p]) => p);
  const two = (over: Record<string, unknown> = {}) => props({ rikmashes: [], fmiData: [work('1', 500), work('2', 500)], ...over });
  const odd = (id: string, attributes: Record<string, unknown>) => ({ id, attributes: { ...sale(id, '1', 700).attributes, ...attributes } });
  const toSplit = (c: HTMLElement) => c.querySelector('.ww-tot-gold strong')!.textContent;

  /** A server that answers `covered`, and says `split` to a proposal. */
  function server({ covered = null, waiting = [], split }: { covered?: unknown; waiting?: unknown[]; split?: unknown } = {}) {
    let next = 100;
    executeAction.mockImplementation(async (key: string) => {
      if (key === 'getSplitCover') return { success: true, data: { covered, cover: null, waiting } };
      if (key === 'createHaluka') return { success: true, data: { createHaluka: { data: { id: String(next++) } } } };
      if (key === 'createTosplit') return split ?? { success: true, data: { createTosplit: { data: { id: '900' } } } };
      return { success: true, data: { configured: false } };
    });
  }

  it('counts only the sales it sends: not a claim, not a sale of another split, not one already divided', async () => {
    server();
    const { container } = render(
      Whowhat,
      two({
        salee: [
          sale('11', '1', 1000),
          odd('12', { holderStatus: 'open' }),
          odd('13', { tosplits: { data: [{ id: '5' }] } }),
          odd('14', { pending: true }),
          odd('15', { splited: true })
        ]
      })
    );
    await fireEvent.click(await confirmButton(container));
    await waitFor(() => expect(calls('createTosplit')).toHaveLength(1));
    expect(toSplit(container)).toBe('1000');
    const { sales, hervachti } = calls('createTosplit')[0].data;
    expect(sales).toEqual([11]);
    expect(hervachti.map((h: any) => h.amount)).toEqual([500, 500]);
    expect(calls('createHaluka').map((p) => p.data.amount)).toEqual([500]);
  });

  it('covers first where the rikma goes by it, and says how much of each share is cover', async () => {
    // noa was covered in full, yossi for 100 of 500: 400 to yossi, and 600 left for both.
    server({ covered: { 'user:1': 500, 'user:2': 100 }, waiting: [{ uid: '2', amount: 1200 }] });
    const { container } = render(Whowhat, two());
    await waitFor(() => expect(container.querySelectorAll('.ww-card')).toHaveLength(2));
    const [noa, yossi] = [...container.querySelectorAll('.ww-card')].map((c) => c.textContent);
    expect(noa).toContain('shop.sp.cover.allSurplus');
    expect(yossi).toContain('shop.sp.cover.parts 400 300');
    expect(container.querySelector('.ww-steps')!.textContent).toContain('shop.sp.cover.over 600');
    expect(container.textContent).toContain('shop.sp.cover.hoursWait yossi · 1200');
    await fireEvent.click(await confirmButton(container));
    await waitFor(() => expect(calls('createTosplit')).toHaveLength(1));
    expect(calls('createTosplit')[0].data.hervachti.map((h: any) => h.amount)).toEqual([300, 700]);
  });

  it('by the shares alone, the screen says nothing about cover', async () => {
    server();
    const { container } = render(Whowhat, two());
    await waitFor(() => expect(container.querySelectorAll('.ww-card')).toHaveLength(2));
    expect(container.textContent).not.toContain('shop.sp.cover');
  });

  it('shows no numbers and proposes nothing until it knows what was covered', async () => {
    executeAction.mockImplementation(async (key: string) => (key === 'getSplitCover' ? { success: false } : { success: true, data: {} }));
    const { container } = render(Whowhat, two());
    await waitFor(() => expect(container.textContent).toContain('shop.sp.cover.unread'));
    expect(container.querySelectorAll('.ww-card')).toHaveLength(0);
    expect(container.textContent).not.toContain('mission.whowhat.confirmSplit');

    server();
    await fireEvent.click([...container.querySelectorAll('button')].find((b) => b.textContent === 'project.hamatanot.tryAgain')!);
    await confirmButton(container);
  });

  it('the books moved under the open screen: shows the new numbers and writes nothing until the next press', async () => {
    server();
    let books = two();
    const refresh = vi.fn(async () => {
      await view.rerender(books);
      return true;
    });
    const view = render(Whowhat, { ...books, refresh });
    const button = await confirmButton(view.container);

    books = two({ salee: [sale('11', '1', 1000), sale('12', '2', 200)] });
    await fireEvent.click(button);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('mission.whowhat.numbersMoved', expect.anything()));
    expect(toSplit(view.container)).toBe('1200');
    expect(calls('createHaluka')).toHaveLength(0);
    expect(calls('createTosplit')).toHaveLength(0);

    await fireEvent.click(await confirmButton(view.container));
    await waitFor(() => expect(calls('createTosplit')).toHaveLength(1));
    expect(calls('createTosplit')[0].data.sales).toEqual([11, 12]);
  });

  it('someone proposed meanwhile: the screen turns to their proposal and does not add a second one', async () => {
    server();
    let books = two();
    const refresh = vi.fn(async () => {
      await view.rerender(books);
      return true;
    });
    const view = render(Whowhat, { ...books, refresh });
    const button = await confirmButton(view.container);
    books = two({
      salee: [odd('11', { in: 1000, pending: true, tosplits: { data: [{ id: '30' }] } })],
      trili: [{ id: '30', attributes: { sales: { data: [{ id: '11' }] }, halukas: { data: [] }, vots: [], hervachti: [] } }]
    });
    await fireEvent.click(button);
    await waitFor(() => expect(view.container.textContent).toContain('shop.sp.ww.pendingTitle'));
    expect(view.container.textContent).not.toContain('mission.whowhat.confirmSplit');
    expect(calls('createTosplit')).toHaveLength(0);
  });

  it('refused by the server because the numbers changed: says so, and the button opens again', async () => {
    server({ split: { success: false, error: { code: 'SPLIT_CHANGED', message: 'x' } } });
    const { container } = render(Whowhat, two());
    await fireEvent.click(await confirmButton(container));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('mission.whowhat.numbersMoved', expect.anything()));
    await confirmButton(container);
  });
});

describe('a standing proposal', () => {
  const calls = (key: string) => executeAction.mock.calls.filter(([k]) => k === key).map(([, p]) => p);
  /** Proposed when only sale 11 was in; 12 came since, 13 is a claim. */
  const standing = () =>
    props({
      rikmashes: [],
      fmiData: [work('1', 500), work('2', 500)],
      salee: [
        { id: '11', attributes: { ...sale('11', '1', 1000).attributes, pending: true, tosplits: { data: [{ id: '30' }] } } },
        sale('12', '1', 200),
        { id: '13', attributes: { ...sale('13', '1', 700).attributes, holderStatus: 'open' } }
      ],
      trili: [
        {
          id: '30',
          attributes: {
            sales: { data: [{ id: '11' }] },
            halukas: { data: [{ id: '100', attributes: { amount: 500, confirmed: false, usersend: by('1'), userrecive: by('2') } }] },
            vots: [{ what: true, users_permissions_user: by('1') }],
            hervachti: [
              { users_permissions_user: by('1'), amount: 500 },
              { users_permissions_user: by('2'), amount: 500 }
            ]
          }
        }
      ]
    });
  const update = (c: HTMLElement) =>
    waitFor(() => {
      const b = [...c.querySelectorAll('button')].find((x) => x.textContent === 'mission.whowhat.updateSplit');
      expect(b).toBeTruthy();
      return b!;
    });

  it('is updated with the sale that came in, and with no money of a claim', async () => {
    executeAction.mockImplementation(async () => ({ success: true, data: {} }));
    const { container } = render(Whowhat, standing());
    await fireEvent.click(await update(container));
    await waitFor(() => expect(calls('updateTosplitProposal')).toHaveLength(1));
    const sent = calls('updateTosplitProposal')[0];
    expect(sent.newSaleIds).toEqual(['12']);
    expect(sent.hervachti.map((h: any) => h.amount)).toEqual([600, 600]);
    expect(calls('getSplitCover')[0]).toMatchObject({ tosplitId: '30' });
  });

  it('says it when the update did not go through', async () => {
    executeAction.mockImplementation(async (key: string) =>
      key === 'updateTosplitProposal' ? { success: false, error: { code: 'STRAPI_ERROR' } } : { success: true, data: {} }
    );
    const { container } = render(Whowhat, standing());
    await fireEvent.click(await update(container));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('mission.whowhat.updateFailed'));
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
