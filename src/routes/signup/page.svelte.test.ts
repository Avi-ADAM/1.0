/**
 * The two screens of the signup: the details, then the declaration alone, with
 * the person's name in it and the one button that opens the account.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import { readable } from 'svelte/store';
import { tick } from 'svelte';
import { DECLARATION_VERSION } from '$lib/declaration/version.js';
import { WORLDWIDE_VERSION } from '$lib/declaration/worldwide.js';
import he from '$lib/translations/he/declaration.json';

const { pageState, submit, track } = vi.hoisted(() => ({
  pageState: { set: (_: object) => {} },
  submit: { fn: null as null | ((e: object) => unknown) },
  track: vi.fn()
}));

vi.mock('$app/state', async () => {
  const { mockPage } = await import('./pageState.test.svelte.js');
  pageState.set = (s: object) => void (mockPage.state = s);
  return { page: mockPage };
});
vi.mock('$app/navigation', () => ({ pushState: (_: string, s: object) => pageState.set(s) }));
vi.mock('$app/forms', () => ({
  enhance: (_form: HTMLFormElement, fn: (e: object) => unknown) => void (submit.fn = fn)
}));
vi.mock('$lib/analytics/track.js', () => ({ track }));
vi.mock('$lib/translations', () => ({
  t: readable((key: string, payload: Record<string, string> = {}) => {
    const value = key.startsWith('declaration.')
      ? key.split('.').slice(1).reduce((v: any, k) => v?.[k], he)
      : key;
    return String(value).replace(/\{\{(\w+)\}\}/g, (_, k) => payload[k] ?? '');
  }),
  locale: readable('he'),
  isRtl: readable(true)
}));

import Page from './+page.svelte';

const data = { concierge: false, track: null, agent: null, meetings: false, prefill: { name: '', email: '' } };
const press = async () => {
  const cancel = vi.fn();
  const after = submit.fn!({ cancel }) as undefined | ((r: object) => Promise<void>);
  await tick();
  return { cancel, after };
};

describe('/signup', () => {
  beforeEach(() => {
    pageState.set({});
    track.mockClear();
    window.scrollTo = vi.fn();
    Element.prototype.scrollIntoView = vi.fn();
  });

  async function filled(props = {}) {
    const view = render(Page, { props: { data, form: null, ...props } });
    const q = <T extends Element = HTMLElement>(s: string) => view.container.querySelector<T>(s)!;
    await fireEvent.input(q('#displayName'), { target: { value: '<img src=x> דנה' } });
    await fireEvent.input(q('#email'), { target: { value: 'dana@x.co' } });
    await fireEvent.input(q('#password'), { target: { value: 'Abcdefgh1' } });
    return { ...view, q };
  }

  it('starts with the details, and the declaration is not on screen', () => {
    const { container } = render(Page, { props: { data, form: null } });
    expect(container.querySelector('.details')!.hasAttribute('hidden')).toBe(false);
    expect(container.querySelector('.declaration-step')!.hasAttribute('hidden')).toBe(true);
  });

  it('stops at the detail that is missing, says so, and sends nothing', async () => {
    const { container } = render(Page, { props: { data, form: null } });
    const { cancel } = await press();
    expect(cancel).toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')?.textContent).toBe('home.amana.errors.nameRequired');
    expect(track).toHaveBeenCalledWith('signup_invalid', { field: 'namerequired' });
    expect(document.activeElement?.id).toBe('displayName');
  });

  it('then holds only the declaration, with the name in it as text, and one button', async () => {
    const { q, container } = await filled();
    const { cancel } = await press();
    expect(cancel).toHaveBeenCalled();
    expect(q('.details').hasAttribute('hidden')).toBe(true);
    const step = q('.declaration-step');
    expect(step.hasAttribute('hidden')).toBe(false);
    expect(step.querySelector('.name')!.textContent).toBe('<img src=x> דנה');
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('input[type="checkbox"]')).toBeNull();
    const confirm = step.querySelectorAll<HTMLButtonElement>('button[type="submit"]');
    expect(confirm).toHaveLength(1);
    expect(confirm[0].textContent!.trim()).toBe('זו ההסכמה שלי');
    expect([confirm[0].name, confirm[0].value]).toEqual(['declaration', DECLARATION_VERSION]);
    expect(document.activeElement?.id).toBe('declaration-title');
    expect(track.mock.calls).toEqual([['declaration_view', { door: 'main' }]]);
  });

  it('reads as the agreed text, in order', async () => {
    const { q } = await filled();
    await press();
    const text = q('.scroll').textContent!.replace(/\s+/g, ' ');
    const parts = [he.worldTitle, he.hereTitle, he.hereIntro, he.nego.text, he.ai.text, he.split.text, he.silence.text, he.hardTitle, he.hard, he.mutual, he.confirm];
    const at = parts.map((p) => text.indexOf(p));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('offers the worldwide agreement after the declaration, unticked, and says what the button agrees to', async () => {
    const { q } = await filled({ data: { ...data, worldwideOffer: true } });
    await press();
    const box = q<HTMLInputElement>('.declaration-step input[type="checkbox"]');
    expect(box.checked).toBe(false);
    expect(box.form).toBe(q('form'));
    const text = q('.scroll').textContent!.replace(/\s+/g, ' ');
    expect(text.indexOf(he.worldwide.join)).toBeGreaterThan(text.indexOf(he.mutual));
    expect(text.indexOf(he.confirm)).toBeGreaterThan(text.indexOf(he.worldwide.join));
    expect(q('#worldwide-text').textContent!.trim()).toBe(he.worldwide.text.replace('{{name}}', '<img src=x> דנה'));

    const says = () => q('[role="status"]').textContent!.replaceAll('\u2060', '').trim();
    const sent = () => new FormData(q<HTMLFormElement>('form'));
    expect(says()).toBe(he.worldwide.onlyHere);
    expect([sent().get('worldwideAsked'), sent().get('worldwide')]).toEqual(['he', null]);
    await fireEvent.click(box);
    expect(says()).toBe(he.worldwide.both);
    expect(sent().get('worldwide')).toBe(WORLDWIDE_VERSION);
  });

  it('shows it as signed to whoever signed it, with the whole declaration still to confirm', async () => {
    const signed = { email: 'dana@x.co', at: '2026-12-20T10:00:00.000Z' };
    const { q } = await filled({ data: { ...data, signed, worldwideOffer: true } });
    expect(q('.received').textContent).toContain(he.worldwide.receivedTitle);
    await press();
    expect(q('.declaration-step input[type="checkbox"]')).toBeNull();
    const text = q('.scroll').textContent!.replace(/\s+/g, ' ');
    expect(text.indexOf(he.worldwide.yours)).toBeLessThan(text.indexOf(he.worldTitle));
    for (const part of [he.hereIntro, he.silence.text, he.hard, he.mutual]) expect(text).toContain(part);
    expect(q('[role="status"]').textContent!.replaceAll('\u2060', '').trim()).toBe(he.worldwide.already);
    expect(q<HTMLButtonElement>('.declaration-confirm').value).toBe(DECLARATION_VERSION);

    // Another email than the one they signed with: the signature will not be
    // tied, so the choice is open again.
    pageState.set({});
    await fireEvent.input(q('#email'), { target: { value: 'other@x.co' } });
    expect(q('#signed-email').textContent!.trim()).toBe(he.worldwide.otherEmail);
    await press();
    expect(q('.declaration-step input[type="checkbox"]')).not.toBeNull();
  });

  it('sends the form from the declaration, and returns to a detail that was refused', async () => {
    const { rerender, q } = await filled();
    await press();
    const back = vi.spyOn(history, 'back').mockImplementation(() => pageState.set({}));
    const { cancel, after } = await press();
    expect(cancel).not.toHaveBeenCalled();
    const form = { errorKey: 'emailTaken' };
    await after!({
      result: { type: 'failure', data: form },
      update: async () => rerender({ data, form })
    });
    await tick();
    expect(back).toHaveBeenCalled();
    expect(q('.details').hasAttribute('hidden')).toBe(false);
    expect(q('[role="alert"]').textContent).toBe('reg.signup.err.emailTaken');
    expect(q<HTMLInputElement>('#password').value).toBe('Abcdefgh1');
    expect(track.mock.calls.map((c) => c[0])).toEqual(['declaration_view', 'signup_submit', 'signup_invalid']);
  });
});
