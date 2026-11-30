<script>
  /**
   * "What are you looking for here?" — asked once before a business import
   * reads the site or the description (see $lib/onboard/importGoal.js for why).
   * Four radio cards; `unsure` is the default so skipping it changes nothing.
   */
  import { t } from '$lib/translations';
  import { IMPORT_GOALS } from '$lib/onboard/importGoal.js';

  /** @type {{ goal: import('$lib/onboard/importGoal.js').ImportGoal }} */
  let { goal = $bindable('unsure') } = $props();
</script>

<fieldset class="goal">
  <legend class="goal-label">{$t('onboard.business.goal.label')}</legend>
  <p class="goal-help">{$t('onboard.business.goal.help')}</p>
  <div class="goal-grid">
    {#each IMPORT_GOALS as g (g)}
      <label class="goal-opt" class:on={goal === g}>
        <input type="radio" name="import-goal" value={g} bind:group={goal} />
        <span class="goal-name">{$t(`onboard.business.goal.${g}`)}</span>
        <span class="goal-hint">{$t(`onboard.business.goal.${g}Hint`)}</span>
      </label>
    {/each}
  </div>
</fieldset>

<style>
  .goal {
    width: 100%;
    border: 0;
    margin: 0;
    padding: 0;
    text-align: start;
  }
  .goal-label {
    font-size: 13px;
    font-weight: 700;
    color: #574010;
    padding: 0;
  }
  .goal-help {
    font-size: 11px;
    color: #574010;
    opacity: 0.8;
    margin: 2px 0 6px;
  }
  .goal-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
  }
  .goal-opt {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px 10px;
    border-radius: 10px;
    border: 1px solid rgba(154, 107, 16, 0.3);
    background: rgba(255, 255, 255, 0.55);
    cursor: pointer;
  }
  .goal-opt.on {
    border-color: #035a3e;
    background: rgba(3, 90, 62, 0.08);
    box-shadow: 0 0 0 1px #035a3e inset;
  }
  .goal-opt:focus-within {
    outline: 2px solid #035a3e;
    outline-offset: 1px;
  }
  .goal-opt input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }
  .goal-name {
    font-size: 13px;
    font-weight: 600;
    color: #3d2c08;
  }
  .goal-hint {
    font-size: 11px;
    color: #574010;
    opacity: 0.85;
  }
</style>
