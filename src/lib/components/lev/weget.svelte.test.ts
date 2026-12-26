import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { readable } from 'svelte/store';

/**
 * Who ends a recurring resource from its monthly card: its holder at once, any other
 * member only by a proposal. The server holds the same line (resourceBookings.test.ts).
 */

const noop = () => {};
const executeAction = vi.fn();

// happy-dom has no Web Animations; the dialog's `fly` would call element.animate.
vi.mock('svelte/transition', () => ({ fly: () => ({ duration: 0 }) }));
vi.mock('svelte-sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('$lib/client/actionClient', () => ({ executeAction }));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$lib/translations', () => ({ t: readable((key: string) => key), isRtl: readable(true), locale: readable('he') }));
vi.mock('$lib/components/money/Money.svelte', () => ({ default: noop }));
vi.mock('$lib/components/money/CurrencySymbol.svelte', () => ({ default: noop }));
vi.mock('$lib/components/equity/EquityPreview.svelte', () => ({ default: noop }));
vi.mock('$lib/components/resource/OfferGap.svelte', () => ({ default: noop }));
vi.mock('./cards/CardHeader.svelte', () => ({ default: noop }));
vi.mock('./cards/VoteStatusDisplay.svelte', () => ({ default: noop }));
vi.mock('$lib/stores/projectStore', () => ({ getProjectData: () => [] }));
vi.mock('$lib/celim/lowbtn.svelte', () => ({ default: noop }));

const Weget = (await import('./weget.svelte')).default;

const card = (over: Record<string, unknown> = {}) =>
  render(Weget as any, {
    props: { askId: '77', projectId: '5', missionBName: 'van', isRecurringCycle: true, cycleReported: true, mashabetahalichId: '40', responsibleUserId: '1', myid: '2', users: [], uids: [], ...over }
  });
const button = (root: HTMLElement, text: string) =>
  [...root.querySelectorAll('button')].find((b) => b.textContent?.includes(text)) as HTMLElement;

describe('weget — ending a recurring resource', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    executeAction.mockResolvedValue({ success: true, data: {} });
  });

  it('the holder is told it is immediate, asked once, and ends it', async () => {
    const { container, baseElement } = card({ myid: '1' });
    expect(container.textContent).toContain('lev.weget.endMineHint');
    expect(container.textContent).not.toContain('lev.weget.proposeEnd');

    await fireEvent.click(button(container, 'lev.weget.doneResource'));
    await tick();
    expect(executeAction).not.toHaveBeenCalled();
    await fireEvent.click(button(baseElement, 'lev.weget.endMineConfirm'));
    await waitFor(() => expect(executeAction).toHaveBeenCalledWith('markResourceDone', { mashabetahalichId: '40', projectId: '5' }));
  });

  it('another member is told it is a proposal, and only a proposal is sent', async () => {
    const { container, baseElement } = card();
    expect(container.textContent).toContain('lev.weget.proposeEndHint');
    expect(container.textContent).toContain('lev.weget.proposeEndCycle');
    expect(container.textContent).not.toContain('lev.weget.endMineHint');

    await fireEvent.click(button(container, 'lev.weget.proposeEnd'));
    await waitFor(() => expect(button(baseElement, 'archive.propose.submit')).toBeTruthy());
    expect(baseElement.textContent).toContain('archive.hours.endOfCycle');
    await fireEvent.click(button(baseElement, 'archive.propose.submit'));
    await waitFor(() => expect(executeAction).toHaveBeenCalled());
    expect(executeAction.mock.calls.map((c) => c[0])).toEqual(['proposeObjectArchive']);
    expect(executeAction.mock.calls[0][1]).toMatchObject({ targetKind: 'resourceInProgress', targetId: '40', scope: 'archive', hoursOutcome: 'endOfCycle' });
  });

  it('a one-off resource has nothing to end', () => {
    const { container } = card({ isRecurringCycle: false, mashabetahalichId: undefined });
    expect(container.textContent).not.toContain('lev.weget.proposeEnd');
    expect(container.textContent).not.toContain('lev.weget.doneResource');
  });
});
