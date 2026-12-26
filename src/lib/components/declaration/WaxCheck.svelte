<script>
  /** A wax seal with a check mark: "this was signed". Decoration; the words beside it say so. */
  /** @type {{ size?: number }} */
  let { size = 38 } = $props();
</script>

<svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
  <path
    fill="#b3005a"
    d="M60 5c9 0 12 6 20 9s15 2 21 9 3 13 7 21 9 11 9 20-7 12-10 20-2 15-9 21-13 3-21 7-11 5-20 5-12-4-20-7-15-2-21-9-3-13-7-21-8-11-8-19 6-12 9-20 2-15 9-21 13-3 21-7 11-8 20-8z"
  />
  <path
    fill="none"
    stroke="#ffe3f0"
    stroke-width="10"
    stroke-linecap="round"
    stroke-linejoin="round"
    d="M38 62l16 16 30-34"
  />
</svg>

<style>
  svg {
    flex: none;
  }
</style>
