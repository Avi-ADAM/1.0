<script>
  /**
   * The personal declaration, as a scroll: the text someone confirms when they
   * open an account, and once more when a member meets a new wording.
   *
   * It is a text to be read, not terms to be ticked, so it holds nothing but
   * the declaration, the person's own name in it, and whatever `children`
   * brings (the one button). The look follows the agreement site's deed:
   * parchment, a gold edge, a scribal hand for the titles and a wax seal.
   *
   * One thing in it is a choice, the worldwide agreement, and `worldwide` says
   * where this person stands with it: `offer` adds it after the declaration's
   * last sentence with an empty checkbox, and `signed` shows it at the top, so
   * what is left to agree to is how things work here. The line under the button
   * always says what pressing it agrees to.
   *
   * The name is someone's input, so it is placed as text, never as HTML.
   */
  import { t, locale } from '$lib/translations';
  import { hasWorldwideText } from '$lib/declaration/worldwide.js';
  import WorldwideClause from './WorldwideClause.svelte';
  import WorldwideSigned from './WorldwideSigned.svelte';

  /**
   * `form`: the id of the form the checkbox belongs to, when the scroll is not
   * inside it. `member`: the account is open already.
   *
   * @type {{
   *   name: string,
   *   headingId?: string,
   *   worldwide?: import('$lib/server/worldwide.js').Worldwide,
   *   form?: string,
   *   member?: boolean,
   *   children?: import('svelte').Snippet
   * }}
   */
  let { name, headingId = 'declaration-title', worldwide = null, form, member = false, children } = $props();

  let joining = $state(false);
  let offered = $derived(worldwide?.state === 'offer' && hasWorldwideText($locale));
  let agreesTo = $derived(
    worldwide?.state === 'signed' ? 'already' : !offered ? '' : joining ? 'both' : 'onlyHere'
  );

  /** Stands where the name goes, so the sentence can be split around it. */
  const HERE = '\u0001';
  let world = $derived($t('declaration.world', { name: HERE }).split(HERE));

  const WAYS = /** @type {const} */ (['nego', 'ai', 'split', 'silence']);
</script>

<article class="scroll" aria-labelledby={headingId}>
  <span class="rod" aria-hidden="true"></span>
  <div class="sheet">
    <h1 id={headingId} tabindex="-1">{$t('declaration.title')}</h1>

    {#if worldwide?.state === 'signed'}
      <WorldwideSigned at={worldwide.at} here={worldwide.here} />
    {/if}

    <section>
      <h2>{$t('declaration.worldTitle')}</h2>
      <p>{world[0]}<bdi class="name">{name || '________'}</bdi>{world[1] ?? ''}</p>
    </section>

    <section>
      <h2>{$t('declaration.hereTitle')}</h2>
      <p>{$t('declaration.hereIntro')}</p>
      <ul>
        {#each WAYS as way (way)}
          <li><strong>{$t(`declaration.${way}.name`)}</strong> {$t(`declaration.${way}.text`)}</li>
        {/each}
      </ul>
    </section>

    <section>
      <h2>{$t('declaration.hardTitle')}</h2>
      <p>{$t('declaration.hard')}</p>
    </section>

    <p class="mutual">{$t('declaration.mutual')}</p>

    {#if offered}
      <WorldwideClause {name} {form} {member} bind:joining />
    {/if}

    <div class="close">
      <svg class="seal" viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <radialGradient id="decl-wax" cx="38%" cy="32%" r="75%">
            <stop offset="0" stop-color="#ff5fae" />
            <stop offset="0.55" stop-color="#d4006a" />
            <stop offset="1" stop-color="#8f0047" />
          </radialGradient>
        </defs>
        <path
          fill="url(#decl-wax)"
          d="M60 5c9 0 12 6 20 9s15 2 21 9 3 13 7 21 9 11 9 20-7 12-10 20-2 15-9 21-13 3-21 7-11 5-20 5-12-4-20-7-15-2-21-9-3-13-7-21-8-11-8-19 6-12 9-20 2-15 9-21 13-3 21-7 11-8 20-8z"
        />
        <circle cx="60" cy="60" r="38" fill="none" stroke="#ffc2df" stroke-opacity="0.55" stroke-width="1.6" />
        <path
          fill="#ffe3f0"
          d="M60 78C47 69 41 62 41 54c0-6 4.5-10.5 10-10.5 4 0 7.2 2 9 5.5 1.8-3.5 5-5.5 9-5.5 5.5 0 10 4.5 10 10.5 0 8-6 15-19 24z"
        />
        <text x="31" y="67" text-anchor="middle" fill="#ffe3f0" font-size="22" font-family="Bellefair, serif">1</text>
        <text x="89" y="67" text-anchor="middle" fill="#ffe3f0" font-size="22" font-family="Bellefair, serif">1</text>
      </svg>
      {@render children?.()}
      {#if agreesTo}
        <!-- `\u2060` keeps the site's name on one line. Without scripts it could not follow the box. -->
        <p class="agrees needs-js" role="status">
          {$t(`declaration.worldwide.${agreesTo}`).replaceAll('1💗1', '1\u2060💗\u20601')}
        </p>
      {/if}
    </div>
  </div>
  <span class="rod" aria-hidden="true"></span>
</article>

<style>
  .scroll {
    --ink: #2a1708;
    --soft: #6a5130;
    --accent: #a3003f;
    --line: #c9a550;
    position: relative;
    z-index: 4;
    width: min(100%, 680px);
    color: var(--ink);
    font-family: 'David', 'Bellefair', 'Times New Roman', serif;
  }
  /* The two rollers a scroll is wound on, wider than the sheet between them. */
  .rod {
    display: block;
    height: 20px;
    border-radius: 99px;
    background: linear-gradient(180deg, #8a5d0c, #fcf6ba 32%, #bf953f 58%, #7a4f0a);
    box-shadow: 0 4px 10px rgba(87, 64, 16, 0.35);
  }
  .sheet {
    margin-inline: 12px;
    padding: 34px clamp(18px, 6vw, 56px) 38px;
    background:
      radial-gradient(ellipse at 50% 0, rgba(255, 255, 255, 0.55), transparent 55%),
      linear-gradient(180deg, #f3deae, #fcf3dd 5%, #f8e9c6 95%, #efd8a4);
    border-inline: 1px solid var(--line);
    box-shadow:
      0 14px 44px rgba(87, 64, 16, 0.22),
      inset 0 0 44px rgba(191, 149, 63, 0.2);
  }
  h1,
  h2 {
    margin: 0;
    font-family: 'StamSefarad', 'Bellefair', 'David', serif;
    font-weight: 400;
    text-align: center;
    text-wrap: balance;
  }
  h1 {
    padding-bottom: 14px;
    border-bottom: 3px double var(--line);
    font-size: clamp(2rem, 8vw, 2.9rem);
    line-height: 1.2;
    color: var(--accent);
  }
  /* Focus moves here when the screen opens; it is not a control. */
  h1:focus {
    outline: none;
  }
  h2 {
    margin: 26px 0 8px;
    font-size: clamp(1.4rem, 5.6vw, 1.8rem);
    line-height: 1.3;
  }
  p,
  li {
    margin: 0;
    font-size: clamp(1.18rem, 4.6vw, 1.34rem);
    line-height: 1.65;
    text-align: start;
  }
  .name {
    font-weight: 700;
    color: var(--accent);
    overflow-wrap: anywhere;
  }
  ul {
    margin: 10px 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 10px;
  }
  li {
    position: relative;
    padding-inline-start: 26px;
  }
  li::before {
    content: '';
    position: absolute;
    inset-inline-start: 4px;
    top: 0.6em;
    width: 9px;
    height: 9px;
    transform: rotate(45deg);
    background: linear-gradient(135deg, #fcf6ba, #aa771c);
    border: 1px solid #aa771c;
  }
  strong {
    font-weight: 700;
    color: #6b1f3d;
  }
  .mutual {
    margin-top: 28px;
    padding-top: 18px;
    border-top: 1px solid var(--line);
    text-align: center;
  }
  .close {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    margin-top: 20px;
  }
  .agrees {
    font-family: 'Heebo', 'Bellefair', sans-serif;
    font-size: 15px;
    font-weight: 600;
    line-height: 1.5;
    color: #4f3a1c;
    text-align: center;
    text-wrap: balance;
  }
  .seal {
    width: 84px;
    height: 84px;
    filter: drop-shadow(0 4px 7px rgba(143, 0, 71, 0.4));
  }
  /* The one button, and the quiet way out beside it: shared by the two screens
     that show the scroll (/signup and /declaration). */
  :global(.declaration-confirm) {
    min-height: 56px;
    max-width: 100%;
    padding: 14px 34px;
    border: 2px solid #c9a550;
    border-radius: 99px;
    background: linear-gradient(135deg, #d4006a, #a3003f);
    box-shadow:
      0 0 0 4px #fcf3dd,
      0 0 0 5px #c9a550,
      0 8px 20px rgba(163, 0, 63, 0.35);
    color: #fff;
    font-family: 'David', 'Bellefair', serif;
    font-size: 1.45rem;
    font-weight: 700;
    line-height: 1.2;
    cursor: pointer;
  }
  :global(.declaration-confirm:hover) {
    background: linear-gradient(135deg, #e00071, #b30046);
  }
  :global(.declaration-confirm:focus-visible),
  :global(.declaration-aside:focus-visible) {
    outline: 3px solid #2a1708;
    outline-offset: 6px;
  }
  :global(.declaration-confirm:disabled) {
    cursor: progress;
    opacity: 0.75;
  }
  :global(.declaration-aside) {
    position: relative;
    z-index: 4;
    min-height: 44px;
    padding: 8px 18px;
    background: none;
    border: none;
    color: #6b4e00;
    font: inherit;
    font-size: 15px;
    text-decoration: underline;
    cursor: pointer;
  }
  @media (forced-colors: active) {
    .sheet {
      border: 1px solid;
    }
  }
</style>
