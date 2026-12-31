import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { readable } from 'svelte/store';

vi.mock('$lib/translations', async (orig) => ({
  ...(await orig<any>()),
  t: readable((key: string) => key)
}));

const { createResource } = vi.hoisted(() => ({ createResource: vi.fn(async (..._a: any[]) => ({ success: true, data: { id: '1' } })) }));
vi.mock('$lib/client/actionClient', async (orig) => ({ ...(await orig<any>()), createResource }));
vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer: vi.fn(async () => ({ data: { mashaabims: { data: [] } } })) }));
vi.mock('$lib/celim/ui/richText.svelte', async () => ({ default: (await import('./Blank.test-stub.svelte')).default }));
vi.mock('$lib/components/equity/EquityPreview.svelte', async () => ({ default: (await import('./Blank.test-stub.svelte')).default }));

import ResourceCreator from './ResourceCreator.svelte';

const open = (initialSpec: any, more: any = {}) => render(ResourceCreator, { props: { projectId: '7', initialSpec, ...more } });

// The form opens full screen, moved to <body>: looked up in the document.
describe('the risk premium in the resource form', () => {
  it('is a number of its own that opens on click and goes away with it', async () => {
    const { getByText } = open({ name: 'Camera', price: 100 });
    expect(document.querySelector('#resource-risk')).toBeNull();
    expect(document.querySelector('#resource-max')).toBeNull();
    await fireEvent.click(getByText('mission.risk.add'));
    expect(document.querySelector('#resource-risk')).not.toBeNull();
    await fireEvent.click(getByText('mission.risk.remove'));
    expect(document.querySelector('#resource-risk')).toBeNull();
  });

  it('opens with the premium a draft brings, also from a link that said it as maxPrice', async () => {
    for (const spec of [{ risk: 50 }, { maxPrice: 150 }]) {
      const { unmount } = open({ name: 'Camera', price: 100, ...spec });
      await waitFor(() => expect((document.querySelector('#resource-risk') as HTMLInputElement)?.value).toBe('50'));
      unmount();
    }
  });

  it('is published inside the value in the rikma, the price staying without it', async () => {
    const { getAllByRole } = open({ name: 'Camera', price: 100, risk: 50 });
    await waitFor(() => expect((document.querySelector('#resource-risk') as HTMLInputElement)?.value).toBe('50'));
    // The one after "cancel".
    const buttons = getAllByRole('button');
    await fireEvent.click(buttons[buttons.findIndex((b) => b.textContent?.includes('resourceCreator.cancel')) + 1]);
    await waitFor(() => expect(createResource).toHaveBeenCalled());
    expect(createResource.mock.calls[0][0]).toMatchObject({ price: 100, easy: 150 });
  });

  it('a public offer keeps its lowest and highest price, with no premium', () => {
    const { queryByText } = open({ name: 'Camera', price: 100 }, { publishMode: true });
    expect(document.querySelector('#resource-max')).not.toBeNull();
    expect(queryByText('mission.risk.add')).toBeNull();
  });
});
