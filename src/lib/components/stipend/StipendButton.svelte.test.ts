import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import { readable } from 'svelte/store';

/**
 * A rikma that put the stipend tool away is not offered a new stipend: the
 * server would refuse it (TOOL_OFF) only after the whole dialog was filled.
 */

const page = vi.hoisted(() => ({ data: {} as Record<string, unknown> }));
vi.mock('$app/state', () => ({ page }));
vi.mock('$lib/translations', () => ({ t: readable((key: string) => key) }));
vi.mock('./StipendProposeDialog.svelte', () => ({ default: () => {} }));

import StipendButton from './StipendButton.svelte';
import { resolveToolset, unreadToolset } from '$lib/plugins/toolset';

const putAway = (key: string) => resolveToolset([{ id: '1', key, status: 'removed', manifest: null }]);
const shown = (toolset?: unknown, props: Record<string, unknown> = {}) => {
  page.data = toolset === undefined ? {} : { toolset };
  render(StipendButton, { projectId: '7', ...props });
  return !!document.querySelector('button');
};

afterEach(cleanup);

describe('StipendButton', () => {
  it('is gone in a rikma that put stipends away, and stays in the others', () => {
    expect(shown(putAway('stipend'))).toBe(false);
    cleanup();
    expect(shown(putAway('gantt'))).toBe(true);
  });

  it('stays when the tools could not be read, or the page does not have them', () => {
    expect(shown(unreadToolset())).toBe(true);
    cleanup();
    expect(shown()).toBe(true);
  });

  it('is gone on a heart card whose rikma put stipends away', () => {
    expect(shown(undefined, { putAway: true })).toBe(false);
  });
});
