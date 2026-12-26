<script>
  /**
   * The "subsistence stipend" entry point (docs/done/PLAN_STIPEND.md §8).
   *
   * One button, wherever the question naturally comes up:
   *   - on my own mission in progress   → "I need a stipend to keep at this"
   *   - on someone else's work, or on a member's row → "I'll fund this"
   *   - in the rikma's stipend tab       → "let's adopt a programme"
   *
   * It only renders where a stipend is actually possible: a rikma that turned
   * the feature off, or put the stipend tool away (PLAN_PLUGINS), gets no
   * button rather than a button that fails. Every use of it starts something
   * new; stipends already running have their own cards and are not touched.
   */
  import { page } from '$app/state';
  import { t } from '$lib/translations';
  import { effectiveStipendPolicy } from '$lib/stipend/computeStipendEquity.js';
  import { isPluginOn } from '$lib/plugins/toolset';
  import StipendProposeDialog from './StipendProposeDialog.svelte';
  // The default fill is the gold/barbi contract pair, so the button reads the
  // same in personal and business, day and night. See ./ui.js.
  import { BTN_PRIMARY } from './ui.js';

  /**
   * @typedef {Object} Props
   * @property {'offer'|'request'|'program'} [intent]
   * @property {string} projectId
   * @property {string} [projectName]
   * @property {Array<{id:string,username:string}>} [members]
   * @property {string} [myId]
   * @property {string} [funderId]
   * @property {string} [recipientId]
   * @property {string} [missionId]
   * @property {string} [missionName]
   * @property {number|null} [marketRate]
   * @property {number|null} [missionValue]
   * @property {number|null} [rikmaTotal]
   * @property {any} [policy] - Project.stipendPolicy (null = legacy = bilateral)
   * @property {number|null} [defaultRate]
   * @property {number|null} [defaultCostShare]
   * @property {string|null} [programId]
   * @property {string} [label]
   * @property {string} [icon]
   * @property {string} [className]
   * @property {boolean} [putAway] - the rikma put the stipend tool away. Only for a page
   *   outside `/moach/<id>` (the lev); inside it the page's own `toolset` says so.
   * @property {() => void} [onDone]
   */

  /** @type {Props} */
  let {
    intent = 'offer',
    projectId,
    projectName = '',
    members = [],
    myId = '',
    funderId = '',
    recipientId = '',
    missionId = '',
    missionName = '',
    marketRate = null,
    missionValue = null,
    rikmaTotal = null,
    policy = null,
    defaultRate = null,
    defaultCostShare = null,
    programId = null,
    label = '',
    icon = '💗',
    className = '',
    putAway = false,
    onDone
  } = $props();

  let open = $state(false);

  // No toolset on the page = not known, and stipends come with every rikma.
  const toolOn = $derived(!putAway && (!page.data?.toolset || isPluginOn(page.data.toolset, 'stipend')));
  const enabled = $derived(toolOn && effectiveStipendPolicy(policy) !== 'off');
  const text = $derived(
    label ||
      (intent === 'request'
        ? $t('stipend.button.request')
        : intent === 'program'
          ? $t('stipend.button.program')
          : $t('stipend.button.offer'))
  );
</script>

{#if enabled}
  <button
    type="button"
    class={className ||
      `flex-1 py-1.5 px-3 ${BTN_PRIMARY} transform hover:-translate-y-0.5 flex items-center justify-center gap-1.5`}
    onclick={(e) => {
      e.stopPropagation();
      open = true;
    }}
    title={text}
  >
    <span aria-hidden="true">{icon}</span>
    <span>{text}</span>
  </button>

  <StipendProposeDialog
    bind:open
    {intent}
    {projectId}
    {projectName}
    {members}
    {myId}
    {funderId}
    {recipientId}
    {missionId}
    {missionName}
    {marketRate}
    {missionValue}
    {rikmaTotal}
    {policy}
    {defaultRate}
    {defaultCostShare}
    {programId}
    {onDone}
  />
{/if}
