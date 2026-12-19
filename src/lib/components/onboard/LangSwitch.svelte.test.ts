/**
 * The switcher became a dropdown once the eighth language (hi) no longer fit a
 * page corner as a row of buttons. A panel that already opened from its own
 * button keeps every language in view (`inline`), and the two-language kiosk
 * keeps its row.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import { tick } from 'svelte';

const { locale, picked } = vi.hoisted(() => ({
  locale: { current: null as any },
  picked: [] as string[]
}));

vi.mock('$lib/translations', async () => {
  const { writable } = await import('svelte/store');
  locale.current = writable('he');
  return { locale: locale.current };
});
vi.mock('$lib/stores/pickLang.js', () => ({
  pickLang: (code: string) => {
    picked.push(code);
    locale.current.set(code);
  }
}));

import LangSwitch from './LangSwitch.svelte';
import { CODES, LOCALE_INFO } from '$lib/i18n/locales.js';


describe('<LangSwitch>', () => {
  it('is a dropdown that names the current language in its own script', async () => {
    const { getByRole, queryByRole, getAllByRole } = render(LangSwitch);
    const trigger = getByRole('button', { expanded: false });
    expect(trigger.textContent).toContain(LOCALE_INFO.he.native);
    expect(queryByRole('listbox')).toBeNull();

    await fireEvent.click(trigger);
    await tick();
    const options = getAllByRole('option');
    expect(options.map((o) => o.textContent?.replace(/\s+/g, ' ').trim().split(' ')[0])).toEqual(
      CODES.map((c) => LOCALE_INFO[c].native.split(' ')[0])
    );
    expect(options.find((o) => o.getAttribute('aria-selected') === 'true')?.getAttribute('lang')).toBe('he-IL');
  });

  it('offers Hindi and closes once it is picked', async () => {
    const { getByRole, queryByRole } = render(LangSwitch);
    await fireEvent.click(getByRole('button', { expanded: false }));
    await tick();
    await fireEvent.click(getByRole('option', { name: /हिन्दी/ }));
    await tick();
    expect(picked).toContain('hi');
    expect(queryByRole('listbox')).toBeNull();
    expect(getByRole('button', { expanded: false }).textContent).toContain('हिन्दी');
  });

  it('lays every language out at once inside a panel', () => {
    const { getAllByRole, queryByRole } = render(LangSwitch, { inline: true });
    expect(queryByRole('listbox')).toBeNull();
    expect(getAllByRole('button')).toHaveLength(CODES.length);
  });

  it('keeps the kiosk row for two languages', () => {
    const { getAllByRole } = render(LangSwitch, { codes: ['he', 'en'], big: true });
    expect(getAllByRole('button')).toHaveLength(2);
  });
});
