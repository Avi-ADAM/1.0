/** The form a member brings something to the rikma's consent with (PLAN_BRING_TO_CONSENT stage 1). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { readable } from 'svelte/store';

const { executeAction } = vi.hoisted(() => ({ executeAction: vi.fn() }));
vi.mock('$lib/client/actionClient', () => ({ executeAction }));
vi.mock('$lib/translations', () => ({ t: readable((key: string) => key), locale: readable('en') }));

import BringToConsent from './BringToConsent.svelte';

const type = (label: string | RegExp, value: string) => fireEvent.input(screen.getByLabelText(label), { target: { value } });
const submit = () => fireEvent.submit(document.querySelector('form')!);
const sent = () => executeAction.mock.calls.filter(([key]) => key === 'bringToConsent').map(([, params]) => params);

describe('BringToConsent', () => {
  const onSent = vi.fn<(sent: { decisionId: string; decided: boolean }) => void>();

  beforeEach(async () => {
    vi.clearAllMocks();
    executeAction.mockImplementation(async (key: string) =>
      key === 'previewLink'
        ? { success: true, data: { name: 'The plan', pictures: [] } }
        : { success: true, data: { decision: { decisionId: '11', status: 'open' } } }
    );
    render(BringToConsent, { projectId: '7', onSent, onCancel: () => {} });
    await type('moach.bring.what', 'A new package');
    await type('moach.bring.why', 'Three meetings instead of one');
  });
  afterEach(cleanup);

  it('sends the words, the full address of the link, and only the chosen terms', async () => {
    await fireEvent.change(screen.getByLabelText('moach.bring.link'), { target: { value: 'docs.example.com/plan' } });
    await type('moach.bring.link', 'docs.example.com/plan');
    await fireEvent.click(screen.getByRole('checkbox', { name: 'moach.bring.price' }));
    await type(/^moach\.bring\.price \(/, '480');
    await submit();
    await waitFor(() => expect(onSent).toHaveBeenCalledWith({ decisionId: '11', decided: false }));
    expect(sent()[0]).toMatchObject({
      projectId: '7',
      question: {
        title: 'A new package',
        text: 'Three meetings instead of one',
        link: 'https://docs.example.com/plan',
        fields: [{ key: 'price', type: 'number', value: 480 }]
      }
    });
  });

  it('shows what the others will see of the link', async () => {
    await type('moach.bring.link', 'https://docs.example.com/plan');
    await fireEvent.change(screen.getByLabelText('moach.bring.link'));
    expect(await screen.findByText('The plan')).toBeTruthy();
  });

  it('does not send an address that is not one', async () => {
    await type('moach.bring.link', 'javascript:alert(1)');
    await submit();
    expect(sent()).toEqual([]);
    expect(screen.getByText('rikmaLinks.urlInvalid')).toBeTruthy();
  });

  it('a failure keeps what was written, and trying again is the same proposal', async () => {
    executeAction.mockRejectedValueOnce(new Error('offline'));
    await submit();
    expect((await screen.findByRole('alert')).textContent).toBe('moach.bring.failed');
    expect((screen.getByLabelText('moach.bring.what') as HTMLInputElement).value).toBe('A new package');
    await submit();
    await waitFor(() => expect(onSent).toHaveBeenCalled());
    const [first, second] = sent();
    expect(first.externalId).toBeTruthy();
    expect(second.externalId).toBe(first.externalId);
  });
});
