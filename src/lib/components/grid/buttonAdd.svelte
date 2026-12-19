<script>
  import Button from "$lib/celim/ui/button.svelte";
  /** @type {{ text?: string, onClick?: () => void }} */
  let { text = '', onClick = () => {} } = $props();
</script>
<Button {text} onClick={onClick}/>