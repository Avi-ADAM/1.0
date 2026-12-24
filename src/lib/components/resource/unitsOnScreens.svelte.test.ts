/**
 * Five of a thing at 500 a month for 24 months is 60,000 on every screen that names a
 * number for it, because that is what the rikma records ($lib/resources/value).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { readable, writable } from 'svelte/store';

const stub = vi.hoisted(() => () => ({ default: () => {} }));

vi.mock('$app/navigation', () => ({ invalidateAll: vi.fn(), goto: vi.fn() }));
vi.mock('$app/state', () => ({ page: { params: { id: '9' }, data: {}, url: new URL('http://localhost/') } }));
vi.mock('$lib/translations', () => ({
  t: readable((key: string) => key),
  locale: writable('en'),
  isRtl: readable(false)
}));
vi.mock('$lib/client/actionClient', () => ({ executeAction: vi.fn(), submitNegoMash: vi.fn() }));
vi.mock('$lib/components/equity/EquityPreview.svelte', stub);
vi.mock('$lib/components/conf/rich.svelte', stub);
vi.mock('$lib/components/conf/locationNego.svelte', stub);
vi.mock('$lib/components/conf/dateNego.svelte', stub);
vi.mock('$lib/components/conf/barb.svelte', stub);
vi.mock('$lib/components/discovery/DiscoveryNav.svelte', stub);
vi.mock('$lib/components/share/ShareLink.svelte', stub);
vi.mock('$lib/components/valueNotice/ValueNotice.svelte', stub);

const Pma = (await import('$lib/components/lev/cards/pma.svelte')).default;
const Nego = (await import('$lib/components/prPr/negoPend.svelte')).default;
const ResourcePage = (await import('../../../routes/(regandnon)/availiableResorce/[id]/+page.svelte')).default;

const need = {
  kindOf: 'monthly',
  price: 500,
  easy: 500,
  hm: 5,
  sqadualed: '2026-01-01T00:00:00.000Z',
  sqadualedf: '2028-01-01T00:00:00.000Z'
};

async function numbers(component: any, props: Record<string, unknown>) {
  const { container } = render(component, { props });
  await tick();
  await tick();
  const text = (container.textContent ?? '').replace(/\s+/g, ' ');
  return (text.match(/\d[\d,.]*/g) ?? []).map((x) => Number(x.replace(/,/g, '')));
}
const card = (terms: Record<string, unknown>) =>
  numbers(Pma, { name: 'Van', projectId: '3', noofusersOk: 1, noofusersNo: 0, noofusersWaiting: 1, users: [], ...need, ...terms });
const form = (terms: Record<string, unknown>) =>
  numbers(Nego, { name1: 'Van', descrip: '', spnot: '', linkto: '', projectId: '3', users: [], onSubmit: vi.fn(), onClose: vi.fn(), ...need, ...terms });
const page = (terms: Record<string, unknown>) =>
  numbers(ResourcePage, {
    data: {
      mId: '9',
      uid: '1',
      tok: true,
      alld: { name: 'Van', ...need, declinedsps: { data: [] }, project: { data: { id: '3', attributes: { projectName: 'Studio' } } }, ...terms }
    }
  });

describe('a resource by the month, several units', () => {
  afterEach(cleanup);

  it.each([['the vote card', card], ['the negotiation form', form], ['the public page', page]] as const)('%s', async (_name, screen) => {
    expect(await screen({})).toContain(60_000);
    cleanup();
    expect(await screen({ hm: 1 })).toContain(12_000);
    cleanup();
    // rent is one price for the whole of it, however long
    const rent = await screen({ kindOf: 'rent' });
    expect(rent).toContain(500);
    expect(rent.filter((n) => n > 500 && n < 1900)).toEqual([]);
    expect(rent).not.toContain(12_000);
  });

  it('one that recurs is named by the cycle, all its units', async () => {
    expect(await card({ recurring: true, sqadualedf: null, recurringNoEnd: true })).toContain(2500);
    cleanup();
    expect(await form({ recurring: true, sqadualedf: null })).toContain(2500);
  });
});
