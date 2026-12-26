import { describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { readable, writable } from 'svelte/store';

/**
 * A rikma that put the stipend tool away (PLAN_PLUGINS) is not asked about a
 * stipend while writing a mission; every other rikma is.
 */

const executeAction = vi.hoisted(() => vi.fn());
const section = vi.hoisted(() => vi.fn());
const page = vi.hoisted(() => ({ params: {}, data: {} as Record<string, unknown>, url: new URL('http://localhost/') }));
const stub = vi.hoisted(() => () => ({ default: () => {} }));

vi.mock('$app/navigation', () => ({ invalidateAll: vi.fn(), goto: vi.fn() }));
vi.mock('$app/state', () => ({ page }));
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
vi.mock('$lib/components/stipend/MissionStipendSection.svelte', () => ({ default: section }));
vi.mock('$lib/components/location/LocationPicker.svelte', stub);
vi.mock('$lib/celim/ui/richText.svelte', stub);
vi.mock('$lib/celim/ui/daterange.svelte', stub);
vi.mock('$lib/components/ui/SkillSelector.svelte', stub);
vi.mock('$lib/components/ui/RoleSelector.svelte', stub);
vi.mock('svelte-multiselect', stub);

vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })));

const { resolveToolset } = await import('$lib/plugins/toolset');
const Mission = (await import('./mission.svelte')).default;

const putAway = (key: string) => resolveToolset([{ id: '1', key, status: 'removed', manifest: null }]);

/** Opens the form, has the section (or a restored draft) set a rate, publishes. */
async function publish(toolset: unknown) {
  cleanup();
  page.data = toolset ? { toolset } : {};
  section.mockReset();
  section.mockImplementation((_anchor: unknown, props: { rate: number }) => {
    props.rate = 20;
  });
  executeAction.mockReset();
  executeAction.mockReturnValue(new Promise(() => {}));
  render(Mission as any, { props: { projectId: '7', id: 0, userslength: 2, name: 'Shop', pu: [], onClose: vi.fn() } });
  await tick();
  await fireEvent.input(document.querySelector('#mission-valph')!, { target: { value: '100' } });
  await fireEvent.click([...document.querySelectorAll('button')].find((b) => b.textContent?.includes('mission.form2.publish'))!);
  await vi.waitFor(() => expect(executeAction).toHaveBeenCalled());
  return { asked: section.mock.calls.length > 0, sent: executeAction.mock.lastCall?.[1] };
}

describe('the stipend part of the mission form', () => {
  it('is gone, and nothing of it is sent, where stipends were put away', async () => {
    const { asked, sent } = await publish(putAway('stipend'));
    expect(asked).toBe(false);
    expect(sent.stipendRate).toBeUndefined();
  });

  it('stays in other rikmas, and when the tools are not known', async () => {
    for (const toolset of [putAway('gantt'), null]) {
      const { asked, sent } = await publish(toolset);
      expect(asked).toBe(true);
      expect(sent.stipendRate).toBe(20);
    }
  });
});
