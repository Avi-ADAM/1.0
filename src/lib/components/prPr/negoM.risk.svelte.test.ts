import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { readable, writable } from 'svelte/store';

/**
 * The risk premium in a counter-offer (PLAN_COVER_THEN_SURPLUS §11). The hourly
 * value that is sent always includes the risk; `baseRate` says how much of it is
 * not for the risk, and is sent only when there is a premium to speak of.
 */

const stub = vi.hoisted(() => () => ({ default: () => {} }));

vi.mock('$app/navigation', () => ({ invalidateAll: vi.fn(), goto: vi.fn() }));
vi.mock('$app/state', () => ({ page: { params: {}, data: {}, url: new URL('http://localhost/') } }));
vi.mock('$lib/translations', () => ({
  t: readable((key: string, vars?: Record<string, unknown>) => (vars ? `${key} ${JSON.stringify(vars)}` : key)),
  locale: writable('en'),
  isRtl: readable(false)
}));
vi.mock('$lib/client/actionClient', () => ({ executeAction: vi.fn(), submitNegoMission: vi.fn() }));
vi.mock('$lib/components/equity/EquityPreview.svelte', stub);
vi.mock('$lib/components/ui/SkillSelector.svelte', stub);
vi.mock('$lib/components/ui/RoleSelector.svelte', stub);
vi.mock('$lib/components/ui/WorkwaySelector.svelte', stub);
vi.mock('$lib/components/conf/rich.svelte', stub);
vi.mock('$lib/components/conf/actsNego.svelte', stub);
vi.mock('$lib/components/conf/locationNego.svelte', stub);
vi.mock('$lib/components/conf/dateNego.svelte', stub);

const NegoM = (await import('./negoM.svelte')).default;

const button = (root: Element, text: string) =>
  [...root.querySelectorAll('button')].find((b) => b.textContent?.includes(text)) as HTMLButtonElement;

async function counter(props: Record<string, unknown>, act: (root: HTMLElement) => Promise<void>) {
  const onSubmit = vi.fn(async (_: any) => ({ success: true }));
  const { container } = render(NegoM as any, {
    props: { name1: 'Shop', descrip: '', noofhours: 10, projectId: '7', isAsk: 1, users: [], onSubmit, onClose: vi.fn(), ...props }
  });
  await tick();
  await act(container);
  await fireEvent.click(button(container, 'nego.submitProposal'));
  await tick();
  return onSubmit.mock.calls[0]?.[0];
}

describe('counter-offer', () => {
  it('has no second field while the mission has no premium', async () => {
    const { container } = render(NegoM as any, { props: { name1: 'Shop', descrip: '', perhour: 100, noofhours: 10, projectId: '7', isAsk: 1, onSubmit: vi.fn() } });
    await tick();
    expect(container.textContent).not.toContain('mission.risk.label');
    expect(button(container, 'mission.risk.add')).toBeTruthy();
  });

  it('taking the premium off sends the value without it, and says there is none', async () => {
    const sent = await counter({ perhour: 200, baseRate: 100 }, async (root) => {
      await fireEvent.click(button(root, 'mission.risk.remove'));
      await tick();
    });
    expect(sent.newValues).toMatchObject({ perhour: 100, baseRate: 100 });
    expect(sent.originalValues).toMatchObject({ perhour: 200, baseRate: 100 });
  });

  it('opening the field without a number changes nothing', async () => {
    const sent = await counter({ perhour: 100 }, async (root) => {
      await fireEvent.click(button(root, 'mission.risk.add'));
      await tick();
    });
    expect(sent?.newValues?.perhour).toBeUndefined();
    expect(sent?.newValues?.baseRate).toBeUndefined();
  });
});
