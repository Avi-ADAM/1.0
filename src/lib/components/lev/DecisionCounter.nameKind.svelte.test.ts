/** A counter on "is our name a brand": three answers, and the picked one goes on the same vote. */
import { expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { readable } from 'svelte/store';

vi.mock('$lib/translations', () => ({
  t: readable((key: string) => key),
  locale: readable('en'),
  isRtl: readable(false)
}));
vi.mock('$lib/client/actionClient', () => ({ executeAction: vi.fn(async () => ({ success: true, data: {} })) }));

const DecisionCounter = (await import('./DecisionCounter.svelte')).default;
const { executeAction } = await import('$lib/client/actionClient');

it('offers the three answers, marks the one on the table and sends the picked one', async () => {
  const onDone = vi.fn();
  const view = render(DecisionCounter as any, {
    props: {
      kind: 'nameKind',
      rounds: { shape: 'nameKind', standingOrder: 0, terms: { nameKind: 'brand' }, keep: { nameKind: 'auto' }, history: [], valueNames: {} },
      decisionId: '41',
      projectId: '7',
      onClose: vi.fn(),
      onDone
    }
  });
  await tick();
  const radios = [...document.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  expect(radios.map((r) => r.checked)).toEqual([false, true, false]);
  expect(document.body.textContent).toContain('lev.decisionCounter.nameKind.descriptive');

  await fireEvent.click(radios[2]);
  await tick();
  await fireEvent.click(view.getAllByText('nego.v.putOnTable')[0]);
  await vi.waitFor(() => expect(onDone).toHaveBeenCalled());
  expect(executeAction).toHaveBeenCalledWith('counterDecision', { projectId: '7', decisionId: '41', terms: { nameKind: 'descriptive' } });
});
