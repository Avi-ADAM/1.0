import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { readable, writable } from 'svelte/store';

/**
 * The risk premium in the mission form (PLAN_COVER_THEN_SURPLUS §11): a second
 * number, only when asked for, and the mission is published at the two together.
 */

const executeAction = vi.hoisted(() => vi.fn());
const stub = vi.hoisted(() => () => ({ default: () => {} }));

vi.mock('$app/navigation', () => ({ invalidateAll: vi.fn(), goto: vi.fn() }));
vi.mock('$app/state', () => ({ page: { params: {}, data: {}, url: new URL('http://localhost/') } }));
vi.mock('$lib/translations', () => ({
  t: readable((key: string, vars?: Record<string, unknown>) => (vars ? `${key} ${JSON.stringify(vars)}` : key)),
  locale: writable('en'),
  isRtl: readable(false)
}));
// The icon package is a barrel of thousands of modules; the form needs these.
vi.mock('@lucide/svelte', () => Object.fromEntries(
  ['Clock', 'Globe', 'Heart', 'Link', 'ListChecks', 'Mail', 'MapPin', 'Maximize2', 'Minimize2', 'Pencil', 'Plus', 'Sparkles', 'Undo2', 'UserPlus', 'WandSparkles', 'X'].map((n) => [n, () => {}])
));
vi.mock('$lib/client/actionClient', () => ({ executeAction }));
vi.mock('$lib/components/shifts/ShiftPlanForm.svelte', () => ({ default: () => {}, emptyShiftPlan: () => ({ enabled: false }) }));
vi.mock('$lib/components/equity/EquityPreview.svelte', stub);
vi.mock('$lib/components/prPr/tasks/crtask.svelte', stub);
vi.mock('$lib/components/prPr/tasks/expandTask.svelte', stub);
vi.mock('./InviteResultCard.svelte', stub);
vi.mock('$lib/components/ui/WorkwaySelector.svelte', stub);
vi.mock('$lib/components/stipend/MissionStipendSection.svelte', stub);
vi.mock('$lib/components/location/LocationPicker.svelte', stub);
vi.mock('$lib/celim/ui/richText.svelte', stub);
vi.mock('$lib/celim/ui/daterange.svelte', stub);
vi.mock('$lib/components/ui/SkillSelector.svelte', stub);
vi.mock('$lib/components/ui/RoleSelector.svelte', stub);
vi.mock('svelte-multiselect', stub);

vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })));

const Mission = (await import('./mission.svelte')).default;

const button = (root: Element, text: string) =>
  [...root.querySelectorAll('button')].find((b) => b.textContent?.includes(text)) as HTMLButtonElement;

describe('mission form', () => {
  async function open() {
    executeAction.mockReset();
    // Never answers: what is checked is what was sent, not the success animation.
    executeAction.mockReturnValue(new Promise(() => {}));
    const { container } = render(Mission as any, {
      props: { projectId: '7', id: 0, userslength: 2, name: 'Shop', pu: [], onClose: vi.fn() }
    });
    await tick();
    return document.body.contains(container) ? document.body : container;
  }

  it('shows one field until the premium is opened, and then the two together', async () => {
    const root = await open();
    expect(root.querySelector('#mission-risk')).toBeNull();
    await fireEvent.input(root.querySelector('#mission-valph')!, { target: { value: '100' } });
    await fireEvent.click(button(root, 'mission.risk.add'));
    await tick();
    await fireEvent.input(root.querySelector('#mission-risk')!, { target: { value: '100' } });
    await tick();
    expect(root.textContent).toMatch(/mission\.form2\.formula \{"rate":"[^"]*200/);
    expect(root.textContent).toMatch(/mission\.risk\.part \{"amount":"[^"]*100/);

    await fireEvent.click(button(root, 'mission.form2.publish'));
    await vi.waitFor(() => expect(executeAction).toHaveBeenCalled());
    expect(executeAction).toHaveBeenLastCalledWith('createMission', expect.objectContaining({ valph: 200, baseRate: 100 }));
  });

  it('closing the premium publishes the plain value', async () => {
    const root = await open();
    await fireEvent.input(root.querySelector('#mission-valph')!, { target: { value: '100' } });
    await fireEvent.click(button(root, 'mission.risk.add'));
    await tick();
    await fireEvent.input(root.querySelector('#mission-risk')!, { target: { value: '100' } });
    await fireEvent.click(button(root, 'mission.risk.remove'));
    await tick();
    expect(root.textContent).toMatch(/mission\.form2\.formula \{"rate":"[^"]*100/);
    expect(root.textContent).not.toContain('mission.risk.part');
    await fireEvent.click(button(root, 'mission.form2.publish'));
    await vi.waitFor(() => expect(executeAction).toHaveBeenCalled());
    expect(executeAction.mock.lastCall?.[1]).toMatchObject({ valph: 100, baseRate: undefined });
  });
});
