<script>
  import { locale } from '$lib/translations';
  import { pickLang } from '$lib/stores/pickLang.js';
  import { CODES, LOCALE_INFO } from '$lib/i18n/locales.js';

  /** @typedef {import('$lib/i18n/locales.js').Locale} LangCode */

  /**
   * `codes` limits the offer (the /exhibit kiosk shows he + en only);
   * `big` is the kiosk's size, for a screen read from a few steps away;
   * `inline` lays every language out at once — for a panel that already opened
   * from its own button (the footer's language and appearance menus), where a
   * menu inside the menu would be one tap too many.
   *
   * Otherwise, once there are more than three languages, the row no longer fits
   * a page corner (eight since `hi`): it is a dropdown — the current language
   * on the button, every language by its own name in the list.
   * @type {{ codes?: LangCode[], big?: boolean, inline?: boolean }}
   */
  let { codes = [...CODES], big = false, inline = false } = $props();

  const ALL = CODES.map((code) => ({
    code,
    label: LOCALE_INFO[code].label,
    native: LOCALE_INFO[code].native,
    bcp47: LOCALE_INFO[code].bcp47
  }));
  let langs = $derived(ALL.filter((l) => codes.includes(l.code)));
  let asMenu = $derived(!inline && langs.length > 3);
  let current = $derived(ALL.find((l) => l.code === $locale) ?? ALL[0]);

  let open = $state(false);
  /** @type {HTMLDivElement | undefined} */
  let root = $state();
  /** @type {HTMLButtonElement | undefined} */
  let trigger = $state();
  /** @type {HTMLUListElement | undefined} */
  let list = $state();

  /** @param {LangCode} code */
  function pick(code) {
    open = false;
    trigger?.focus();
    if ($locale === code) return;
    pickLang(code);
  }

  function focusItem(/** @type {number} */ i) {
    const items = list?.querySelectorAll('button');
    if (!items?.length) return;
    const n = items.length;
    /** @type {HTMLButtonElement} */ (items[((i % n) + n) % n]).focus();
  }

  async function toggle() {
    open = !open;
    if (open) {
      await Promise.resolve();
      focusItem(Math.max(0, langs.findIndex((l) => l.code === $locale)));
    }
  }

  /** @param {KeyboardEvent} e */
  function onListKey(e) {
    const items = [...(list?.querySelectorAll('button') ?? [])];
    const i = items.indexOf(/** @type {HTMLButtonElement} */ (document.activeElement));
    if (e.key === 'ArrowDown') (e.preventDefault(), focusItem(i + 1));
    else if (e.key === 'ArrowUp') (e.preventDefault(), focusItem(i - 1));
    else if (e.key === 'Home') (e.preventDefault(), focusItem(0));
    else if (e.key === 'End') (e.preventDefault(), focusItem(items.length - 1));
    else if (e.key === 'Tab') open = false;
  }

  /** @param {MouseEvent} e */
  function onDocPointer(e) {
    if (open && root && !root.contains(/** @type {Node} */ (e.target))) open = false;
  }

  /** @param {KeyboardEvent} e */
  function onDocKey(e) {
    if (e.key === 'Escape' && open) {
      open = false;
      trigger?.focus();
    }
  }
</script>

<svelte:document onpointerdown={onDocPointer} onkeydown={onDocKey} />

{#if asMenu}
  <div class="lang-menu-wrap" class:big bind:this={root}>
    <button
      type="button"
      class="lang-switch lang-trigger"
      bind:this={trigger}
      onclick={toggle}
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-label="language: {current.native}"
    >
      <svg class="globe" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2" />
        <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" fill="none" stroke="currentColor" stroke-width="2" />
      </svg>
      <span class="lang-btn active" lang={current.bcp47}>{current.native}</span>
      <svg class="chev" class:up={open} viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
        <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
    {#if open}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <ul class="lang-list" role="listbox" aria-label="language" bind:this={list} onkeydown={onListKey}>
        {#each langs as l (l.code)}
          <li role="presentation">
            <button
              type="button"
              role="option"
              class="lang-option"
              class:active={$locale === l.code}
              aria-selected={$locale === l.code}
              lang={l.bcp47}
              onclick={() => pick(l.code)}
            >
              <span class="native">{l.native}</span>
              <span class="code" aria-hidden="true">{l.code.toUpperCase()}</span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
{:else}
  <div class="lang-switch" class:big class:wrap={inline} role="group" aria-label="language">
    {#each langs as l (l.code)}
      <button
        type="button"
        class="lang-btn"
        class:active={$locale === l.code}
        onclick={() => pick(l.code)}
        aria-pressed={$locale === l.code}
        title={l.native}
        lang={l.bcp47}
      >
        {l.label}
      </button>
    {/each}
  </div>
{/if}

<style>
  .lang-switch {
    display: inline-flex;
    gap: 3px;
    padding: 3px;
    background: rgba(255, 248, 220, 0.55);
    border: 1px solid rgba(218, 165, 32, 0.35);
    border-radius: 999px;
    backdrop-filter: blur(6px);
    font-family: 'Heebo', 'Noto Sans Devanagari', sans-serif;
  }
  /* Inside a panel: as many rows as it takes, never a scrollbar. */
  .lang-switch.wrap {
    flex-wrap: wrap;
    justify-content: center;
    border-radius: 14px;
    max-width: 15rem;
  }
  .lang-btn {
    appearance: none;
    border: none;
    background: transparent;
    color: #6c4a07;
    font-weight: 700;
    font-size: 12px;
    line-height: 1;
    padding: 5px 9px;
    border-radius: 999px;
    cursor: pointer;
    transition:
      background 160ms ease,
      color 160ms ease,
      transform 160ms ease;
    min-width: 30px;
  }
  .lang-btn:hover {
    background: rgba(218, 165, 32, 0.18);
  }
  .lang-btn.active {
    background: linear-gradient(135deg, #f6c34d, #c98a16);
    color: #fff;
    box-shadow: 0 1px 4px rgba(190, 24, 93, 0.18);
  }
  .big {
    gap: 6px;
    padding: 6px;
  }
  .big .lang-btn {
    font-size: 22px;
    padding: 12px 20px;
    min-width: 64px;
  }
  .lang-btn:focus-visible,
  .lang-trigger:focus-visible,
  .lang-option:focus-visible {
    outline: 2px solid #e91e8c;
    outline-offset: 1px;
  }

  /* ── dropdown ── */
  .lang-menu-wrap {
    position: relative;
    display: inline-block;
  }
  .lang-trigger {
    align-items: center;
    cursor: pointer;
    color: #6c4a07;
    padding-inline-start: 8px;
    appearance: none;
  }
  .lang-trigger .lang-btn {
    pointer-events: none;
  }
  .chev {
    margin-inline-end: 4px;
    transition: transform 160ms ease;
  }
  .chev.up {
    transform: rotate(180deg);
  }
  .lang-list {
    position: absolute;
    top: calc(100% + 6px);
    inset-inline-end: 0;
    z-index: 1000;
    min-width: 11rem;
    max-height: min(70vh, 22rem);
    overflow-y: auto;
    margin: 0;
    padding: 4px;
    list-style: none;
    background: #fffaf0;
    border: 1px solid rgba(218, 165, 32, 0.45);
    border-radius: 12px;
    box-shadow: 0 10px 30px rgb(0 0 0 / 0.18);
    font-family: 'Heebo', 'Noto Sans Devanagari', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans SC', sans-serif;
  }
  .lang-option {
    appearance: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    padding: 8px 10px;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: #6c4a07;
    font-size: 14px;
    font-weight: 600;
    text-align: start;
    cursor: pointer;
  }
  .lang-option:hover {
    background: rgba(218, 165, 32, 0.16);
  }
  .lang-option.active {
    background: linear-gradient(135deg, #f6c34d, #c98a16);
    color: #fff;
  }
  .lang-option .code {
    font-size: 11px;
    font-weight: 700;
    opacity: 0.6;
  }
  .big .lang-option {
    font-size: 22px;
    padding: 12px 16px;
  }
</style>
