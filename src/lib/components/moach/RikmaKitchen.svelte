<!--
  The rikma's kitchen: talking to whoever is on the rikma's page right now
  (docs/inprogress/PLAN_RIKMA_VOICE.md; the logic is $lib/realtime/voice.svelte.ts).

  Off by default. The button shows up only when there is somebody to talk to —
  another member viewing the rikma, or somebody already in the kitchen. While
  this member is inside, the pill stays on the screen wherever they scroll and
  whichever tool they open: an open microphone is never out of sight.

  It stands on the same side as the accessibility button, one slot above it
  (`--rail-*` in app.postcss).
-->
<script lang="ts">
  import Coffee from '@lucide/svelte/icons/coffee';
  import LogOut from '@lucide/svelte/icons/log-out';
  import Mic from '@lucide/svelte/icons/mic';
  import MicOff from '@lucide/svelte/icons/mic-off';
  import { nameOf } from '$lib/translation/memberName';
  import { t } from '$lib/translations';
  import type { RikmaVoice, Seat } from '$lib/realtime/voice.svelte';

  type Member = { id: string | number; attributes: Record<string, any> };

  let {
    voice,
    uid,
    members = [],
    viewers = 0,
    imageUrl
  }: {
    voice: RikmaVoice;
    uid: string;
    members?: Member[];
    /** How many other members are viewing the rikma now. */
    viewers?: number;
    imageUrl: (url: string | undefined) => string;
  } = $props();

  const NO_FACE = 'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png';

  let asking = $state(false);

  let byId = $derived(new Map(members.map((m) => [String(m.id), m])));
  const name = (seat: Seat) => {
    if (seat.uid === uid) return $t('moach.voice.me');
    const m = byId.get(seat.uid);
    return m ? $nameOf(m.attributes) : $t('moach.voice.someone');
  };
  const face = (seat: Seat) => imageUrl(byId.get(seat.uid)?.attributes?.profilePic?.data?.attributes?.url) || NO_FACE;

  let inside = $derived(voice.status === 'in');
  let shown = $derived(inside || voice.status === 'entering' || !!voice.error || viewers > 0 || voice.others.length > 0);

  let whoIsIn = $derived(
    voice.others.length === 0
      ? ''
      : voice.others.length === 1
        ? $t('moach.voice.inOne', { name: name(voice.others[0]) })
        : $t('moach.voice.inMany', { count: voice.others.length })
  );

  /** What each face says in words, for the tooltip and a screen reader. */
  const about = (seat: Seat) => {
    const link = seat.uid === uid ? 'connected' : voice.links[seat.sid];
    const say =
      link === 'failed'
        ? $t('moach.voice.noLink')
        : link !== 'connected'
          ? $t('moach.voice.linking')
          : seat.mic
            ? $t('moach.voice.micOn')
            : $t('moach.voice.micOff');
    return `${name(seat)} · ${say}`;
  };
  let unreachable = $derived(voice.others.filter((s) => voice.links[s.sid] === 'failed'));

  function enter(withMic: boolean) {
    asking = false;
    void voice.enter(withMic);
  }
  function toggle() {
    voice.error = null;
    asking = !asking;
  }
  /** Escape closes the question, and focus goes back to the button. */
  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && asking) {
      asking = false;
      opener?.focus();
    }
  }
  let opener = $state<HTMLButtonElement | null>(null);
</script>

<svelte:window {onkeydown} />

{#if shown}
  <section class="kitchen" aria-label={$t('moach.voice.region')}>
    {#if voice.error}
      <p class="note bad" role="alert">{$t(`moach.voice.error.${voice.error}`)}</p>
    {/if}

    {#if inside}
      {#if voice.needsTap}
        <button type="button" class="note tap" onclick={() => voice.hear()}>{$t('moach.voice.tapToHear')}</button>
      {/if}
      {#if voice.away}
        <p class="note" role="status">{$t('moach.voice.away')}</p>
      {:else if unreachable.length}
        <p class="note bad" role="status">{$t('moach.voice.unreachable', { names: unreachable.map(name).join(', ') })}</p>
      {:else if voice.others.length === 0}
        <p class="note" role="status">{$t('moach.voice.alone')}</p>
      {/if}

      <div class="bar">
        <ul class="faces">
          {#each voice.seats as seat (seat.sid)}
            <li title={about(seat)}>
              <span
                class="face"
                class:speaking={voice.speaking.has(seat.uid)}
                class:linking={seat.uid !== uid && voice.links[seat.sid] !== 'connected'}
              >
                <img src={face(seat)} alt={about(seat)} />
                {#if !seat.mic}<span class="muted" aria-hidden="true"><MicOff size={11} /></span>{/if}
              </span>
              <span class="name" dir="auto" aria-hidden="true">{name(seat)}</span>
            </li>
          {/each}
        </ul>
        <button
          type="button"
          class="round"
          class:live={voice.mic}
          disabled={voice.micBusy}
          aria-pressed={voice.mic}
          title={voice.mic ? $t('moach.voice.turnOff') : $t('moach.voice.turnOn')}
          aria-label={$t('moach.voice.micButton')}
          onclick={() => voice.setMic(!voice.mic)}
        >
          {#if voice.mic}<Mic size={20} aria-hidden="true" />{:else}<MicOff size={20} aria-hidden="true" />{/if}
        </button>
        <button
          type="button"
          class="round"
          title={$t('moach.voice.leave')}
          aria-label={$t('moach.voice.leave')}
          onclick={() => voice.leave()}
        >
          <LogOut size={18} class="rtl:-scale-x-100" aria-hidden="true" />
        </button>
      </div>
    {:else}
      {#if asking}
        <div class="card" id="kitchen-ask">
          <p class="title">{whoIsIn || $t('moach.voice.title')}</p>
          <p class="explain">{$t('moach.voice.explain')}</p>
          <div class="choices">
            <button type="button" class="go" onclick={() => enter(true)}>
              <Mic size={16} aria-hidden="true" />{$t('moach.voice.withMic')}
            </button>
            <button type="button" class="soft" onclick={() => enter(false)}>{$t('moach.voice.listenOnly')}</button>
          </div>
        </div>
      {/if}
      <button
        type="button"
        class="open"
        class:busy={voice.others.length > 0}
        bind:this={opener}
        disabled={voice.status === 'entering'}
        aria-expanded={asking}
        aria-controls="kitchen-ask"
        onclick={toggle}
      >
        <Coffee size={20} aria-hidden="true" />
        <span aria-live="polite">
          {voice.status === 'entering' ? $t('moach.voice.entering') : whoIsIn || $t('moach.voice.open')}
        </span>
      </button>
    {/if}
  </section>
{/if}

<style>
  .kitchen {
    position: fixed;
    z-index: 45;
    inset-inline-start: var(--rail-inset, 0.75rem);
    bottom: calc(var(--rail-bottom, 5rem) + var(--rail-step, 3.5rem));
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
    max-width: min(23rem, calc(100vw - 2 * var(--rail-inset, 0.75rem)));
    font-size: 0.85rem;
    text-align: start;
    color: #ede5d8;
  }
  .open,
  .bar,
  .card,
  .note {
    background: #0e0d0c;
    border: 1px solid var(--gold, #d4af37);
    box-shadow: 0 4px 18px rgb(0 0 0 / 0.45);
  }
  .open {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    max-width: 100%;
    padding: 0.4rem 0.9rem;
    border-radius: 9999px;
    font-weight: 600;
    cursor: pointer;
  }
  .open :global(svg) {
    flex-shrink: 0;
    color: var(--gold, #d4af37);
  }
  .open:disabled {
    cursor: progress;
    opacity: 0.8;
  }
  /* Somebody is in there: the same warm light as a speaking face. */
  .open.busy {
    box-shadow: 0 0 18px rgb(251 191 36 / 0.45);
  }
  .card {
    padding: 0.9rem 1rem;
    border-radius: 1rem;
  }
  .title {
    font-weight: 700;
    color: #fff;
  }
  .explain {
    margin-top: 0.35rem;
    line-height: 1.5;
  }
  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.75rem;
  }
  .choices button {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    min-height: 2.5rem;
    padding: 0.35rem 0.9rem;
    border-radius: 9999px;
    border: 1px solid var(--gold, #d4af37);
    font-weight: 600;
    cursor: pointer;
  }
  .choices .go {
    background: #fbbf24;
    border-color: #fbbf24;
    color: #1c1403;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    max-width: 100%;
    padding: 0.45rem 0.6rem;
    border-radius: 1.5rem;
  }
  .faces {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    min-width: 0;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .faces li {
    display: grid;
    justify-items: center;
    width: 3rem;
  }
  .face {
    position: relative;
    display: block;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 9999px;
    outline: 2px solid transparent;
    outline-offset: 1px;
    transition: outline-color 0.15s;
  }
  .face img {
    width: 100%;
    height: 100%;
    border-radius: inherit;
    object-fit: cover;
  }
  /* Not green: on this page a green ring is a running timer. */
  .face.speaking {
    outline-color: #fbbf24;
  }
  .face.linking img {
    opacity: 0.45;
    filter: grayscale(1);
  }
  .muted {
    position: absolute;
    inset-inline-end: -0.2rem;
    bottom: -0.2rem;
    display: grid;
    place-items: center;
    width: 1.1rem;
    height: 1.1rem;
    border-radius: 9999px;
    background: #3f3a35;
    color: #fff;
  }
  .name {
    max-width: 100%;
    margin-top: 0.15rem;
    overflow: hidden;
    font-size: 0.68rem;
    line-height: 1.2;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .round {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    border-radius: 9999px;
    border: 1px solid #6b6259;
    background: #2a2622;
    color: #ede5d8;
    cursor: pointer;
  }
  .round.live {
    background: #fbbf24;
    border-color: #fbbf24;
    color: #1c1403;
  }
  .round:disabled {
    opacity: 0.6;
    cursor: progress;
  }
  .note {
    padding: 0.45rem 0.8rem;
    border-radius: 0.8rem;
    line-height: 1.4;
  }
  .note.bad {
    border-color: #fca5a5;
    color: #fecaca;
  }
  .note.tap {
    background: #fbbf24;
    color: #1c1403;
    font-weight: 700;
    cursor: pointer;
  }
  button {
    font-family: inherit;
  }
  button:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 2px;
  }
</style>
