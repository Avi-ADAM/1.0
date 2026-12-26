<script>
  /**
   * The worldwide agreement, inside the declaration and by choice: after its last
   * sentence, before the seal, with an empty checkbox. Unticked, the lines wait in
   * a softer ink; ticked, they are written in like the rest.
   *
   * It is never ticked for anyone. `worldwideAsked` tells the server that the
   * choice was on screen, and in which language it was read, so whoever left it
   * empty is not asked again.
   */
  import { t, locale } from '$lib/translations';
  import { WORLDWIDE_VERSION } from '$lib/declaration/worldwide.js';

  /** @type {{ name: string, form?: string, member?: boolean, joining?: boolean }} */
  let { name, form, member = false, joining = $bindable(false) } = $props();

  /** Stands where the name goes, so the sentence can be split around it. */
  const HERE = '\u0001';
  let text = $derived($t('declaration.worldwide.text', { name: HERE }).split(HERE));
</script>

<section class="clause">
  <h2>{$t('declaration.worldwide.title')}</h2>
  <input type="hidden" name="worldwideAsked" value={$locale} {form} />
  <label>
    <input
      type="checkbox"
      name="worldwide"
      value={WORLDWIDE_VERSION}
      bind:checked={joining}
      aria-describedby="worldwide-text worldwide-why"
      {form}
    />
    <span>{$t('declaration.worldwide.join')}</span>
  </label>
  <p class={['text', { joining }]} id="worldwide-text">
    {text[0]}<bdi>{name || '________'}</bdi>{text[1] ?? ''}
  </p>
  <p class="why" id="worldwide-why">
    {$t(`declaration.worldwide.${member ? 'whyMember' : 'why'}`).replaceAll('1💗1', '1\u2060💗\u20601')}
  </p>
</section>

<style>
  .clause {
    margin-top: 26px;
    padding-top: 20px;
    border-top: 3px double #c9a550;
  }
  h2 {
    margin: 0 0 8px;
    font-family: 'StamSefarad', 'Bellefair', 'David', serif;
    font-size: clamp(1.4rem, 5.6vw, 1.8rem);
    font-weight: 400;
    line-height: 1.3;
    text-align: center;
    text-wrap: balance;
  }
  label {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 48px;
    font-size: clamp(1.18rem, 4.6vw, 1.34rem);
    font-weight: 700;
    line-height: 1.35;
    cursor: pointer;
  }
  input[type='checkbox'] {
    appearance: none;
    flex: none;
    width: 32px;
    height: 32px;
    margin: 0;
    border: 2px solid #7a4f0a;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.75);
    cursor: pointer;
  }
  input[type='checkbox']:checked {
    border-color: #8f0047;
    background:
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.6 4.6L19 7.5'/%3E%3C/svg%3E")
        center / 22px no-repeat,
      linear-gradient(135deg, #d4006a, #a3003f);
  }
  input[type='checkbox']:focus-visible {
    outline: 3px solid #2a1708;
    outline-offset: 3px;
  }
  p {
    margin: 0;
    padding-inline-start: 44px;
    text-align: start;
  }
  .text {
    margin-top: 4px;
    font-size: clamp(1.18rem, 4.6vw, 1.34rem);
    line-height: 1.6;
    color: #6a5130;
    transition: color 0.2s;
  }
  .text.joining {
    color: inherit;
  }
  .text bdi {
    font-weight: 700;
    overflow-wrap: anywhere;
  }
  .why {
    margin-top: 12px;
    font-family: 'Heebo', 'Bellefair', sans-serif;
    font-size: 15px;
    line-height: 1.55;
    color: #5d4526;
  }
  @media (prefers-reduced-motion: reduce) {
    .text {
      transition: none;
    }
  }
  @media (forced-colors: active) {
    input[type='checkbox'] {
      appearance: auto;
    }
  }
</style>
