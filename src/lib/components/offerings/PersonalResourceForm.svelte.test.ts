import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { readable } from 'svelte/store';
import offerings from '$lib/translations/en/offerings.json';
import mission from '$lib/translations/en/mission.json';

/**
 * The person only says what they have. A name the catalog knows brings a template with
 * the fields it would complete; one it does not know brings nothing, and saving is the
 * same press either way.
 */
const { executeAction } = vi.hoisted(() => ({ executeAction: vi.fn() }));
vi.mock('$lib/client/actionClient', () => ({ executeAction }));
vi.mock('svelte-sonner', () => ({ toast: { success: vi.fn(), warning: vi.fn() } }));
vi.mock('$lib/translations', () => {
  const words: any = { offerings, mission };
  const t = readable((key: string, vars: Record<string, unknown> = {}) => {
    const hit = key.split('.').reduce<any>((node, part) => node?.[part], words);
    return String(hit ?? key).replace(/\{\{(\w+)\}\}/g, (_, k) => String(vars[k] ?? ''));
  });
  return { t, locale: readable('en'), isRtl: readable(false) };
});

const Form = (await import('./PersonalResourceForm.svelte')).default;
const words = offerings.resourceForm;

const catalog = [
  { id: '1', attributes: { name: 'Projector', descrip: 'Full HD', kindOf: 'rent', price: 350, linkto: '' } }
];
let answer: any;
const sent = () => executeAction.mock.calls.filter(([key]) => key === 'createPersonalResource').map(([, p]) => p);

beforeEach(() => {
  answer = { success: true, data: { id: '9', name: 'x', saleError: null } };
  executeAction.mockReset();
  executeAction.mockImplementation(async (key: string) =>
    key === 'loadCatalog' ? { success: true, data: catalog } : answer
  );
});

async function open() {
  const onCreated = vi.fn();
  render(Form, { currency: 'ILS', onCreated });
  await waitFor(() => expect(executeAction).toHaveBeenCalled());
  await new Promise((r) => setTimeout(r));
  const name = screen.getByRole('combobox') as HTMLInputElement;
  const type = async (value: string) => {
    name.value = value;
    await fireEvent.input(name);
  };
  const save = () => fireEvent.click(screen.getAllByTitle(words.submit)[0]);
  return { onCreated, type, save };
}

describe('PersonalResourceForm', () => {
  it('saves a thing the catalog never heard of, asking nothing about it', async () => {
    const { onCreated, type, save } = await open();
    await type('Kiln');
    expect(screen.queryByText(words.use)).toBeNull();
    await save();
    await waitFor(() => expect(onCreated).toHaveBeenCalledOnce());
    expect(sent()).toEqual([expect.objectContaining({ name: 'Kiln', mashaabimId: undefined, offerScope: 'rikma' })]);
  });

  it('shows what a template completes, completes it on a press, and takes it back', async () => {
    const { type, save } = await open();
    await type('projector');
    expect(screen.getByText('Full HD')).toBeTruthy();
    const descrip = screen.getByLabelText(offerings.resource.descrip) as HTMLTextAreaElement;
    expect(descrip.value).toBe('');

    await fireEvent.click(screen.getByText(words.use));
    expect(descrip.value).toBe('Full HD');
    await fireEvent.click(screen.getByText(words.undo));
    expect(descrip.value).toBe('');

    // Going on without its words still ties the resource to it.
    await save();
    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0]).toMatchObject({ name: 'projector', descrip: '', price: 0, mashaabimId: '1' });
  });

  it('says what is missing instead of failing quietly', async () => {
    const { save } = await open();
    await save();
    expect(screen.getByText(words.nameMissing)).toBeTruthy();
    expect(sent()).toEqual([]);
  });

  it('keeps what was typed when the server refuses', async () => {
    answer = { success: false, error: { code: 'X', message: 'x' } };
    const { onCreated, type, save } = await open();
    await type('Kiln');
    await save();
    await waitFor(() => expect(screen.getAllByText(words.failed).length).toBeGreaterThan(0));
    expect((screen.getByRole('combobox') as HTMLInputElement).value).toBe('Kiln');
    expect(onCreated).not.toHaveBeenCalled();
  });
});
