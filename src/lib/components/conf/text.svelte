<script lang="ts">
  /** A line of text, a few lines, or a link: what is on the table, and yours. */
  import NegoField from '$lib/components/nego/NegoField.svelte';
  import WordDiff from '$lib/components/nego/WordDiff.svelte';

  type Props = {
    /** The version on the table. */
    text?: any;
    textb?: any;
    lebel?: string;
    kind?: 'text' | 'long' | 'link';
    rows?: number;
    placeholder?: string;
  };
  let { text, textb = $bindable(), lebel = '', kind = 'text', rows = 3, placeholder = '' }: Props = $props();

  const id = $props.id();
  const plain = (v: unknown) => (v == null || v === 'undefined' ? '' : String(v));
  const changed = $derived(plain(text) !== plain(textb));
  // Typing the old words back is "no change", including where there were none.
  const write = (v: string) => (textb = v === plain(text) ? text : v);
</script>

<NegoField label={lebel} inputId={id} {changed} onundo={() => (textb = text)}>
  {#if kind === 'long'}
    <textarea {id} class="nego-input" {rows} {placeholder} dir="auto" value={plain(textb)} oninput={(e) => write(e.currentTarget.value)}></textarea>
  {:else}
    <input
      {id}
      class="nego-input"
      {placeholder}
      type={kind === 'link' ? 'url' : 'text'}
      dir={kind === 'link' ? 'ltr' : 'auto'}
      value={plain(textb)}
      oninput={(e) => write(e.currentTarget.value)}
    />
  {/if}
  {#if changed && kind !== 'link' && plain(text)}<WordDiff from={text} to={textb} />{/if}
</NegoField>
