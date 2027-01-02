<script module lang="ts">
  /** The menu's own line icons, on a 24 grid. Drawn in the colour of the text around them. */
  const PATHS = {
    home: '<path d="M3.5 10.8 12 3.5l8.5 7.3v8.6a1.1 1.1 0 0 1-1.1 1.1H4.6a1.1 1.1 0 0 1-1.1-1.1z"/><path d="M12 17.3c-2.4-1.7-3.3-2.8-3.3-4a1.75 1.75 0 0 1 3.3-.8 1.75 1.75 0 0 1 3.3.8c0 1.2-.9 2.3-3.3 4z"/>',
    buy: '<path d="M5.5 8h13l-.9 12.5H6.4z"/><path d="M9 10.5V6.7a3 3 0 0 1 6 0v3.8"/>',
    doing: '<rect x="3.5" y="7.5" width="17" height="12.5" rx="2"/><path d="M9 7.5V5.6a1.1 1.1 0 0 1 1.1-1.1h3.8A1.1 1.1 0 0 1 15 5.6v1.9M3.5 13h17"/>',
    me: '<circle cx="12" cy="8" r="3.9"/><path d="M4.5 20.5c.4-4 3.4-6.2 7.5-6.2s7.1 2.2 7.5 6.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    all: '<path d="M5.5 5.5h.01M12 5.5h.01M18.5 5.5h.01M5.5 12h.01M12 12h.01M18.5 12h.01M5.5 18.5h.01M12 18.5h.01M18.5 18.5h.01" stroke-width="4"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    out: '<path d="M8 16L17 7M9.5 7H17v7.5"/>',
    guide: '<path d="M5.5 4.5H16a2.5 2.5 0 0 1 2.5 2.5v13H8a2.5 2.5 0 0 1-2.5-2.5zM9 9h6M9 12.5h6"/>',
    look: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>',
    meet: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    task: '<path d="M10.5 6.5H20M10.5 12H20M10.5 17.5H20M4 6.5l1.3 1.3 2.2-2.3M4 12l1.3 1.3L7.5 11M4 17.5l1.3 1.3 2.2-2.3"/>',
    mission: '<path d="M6 21V4M6 5c3-1.8 6 1.6 12 0v8.5c-6 1.6-9-1.8-12 0"/>',
    resource: '<path d="M12 3.5L20 8v8l-8 4.5L4 16V8zM4 8l8 4.5L20 8M12 12.5v8"/>',
    rikma: '<circle cx="12" cy="7" r="3"/><circle cx="6.5" cy="16.5" r="3"/><circle cx="17.5" cy="16.5" r="3"/><path d="M10.5 9.7l-2.4 4M13.5 9.7l2.4 4M9.5 16.5h5"/>',
    direct: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>',
    service: '<path d="M4 19.5h16M6 16.5a6 6 0 0 1 12 0zM12 10.5V8.5M10.5 8.5h3"/>',
    product: '<rect x="4" y="9.5" width="16" height="10.5" rx="1.5"/><path d="M12 9.5V20M4 13.5h16M12 9.5C9 9.5 7.5 8.2 7.5 6.7S9 4.6 10 5.5s2 4 2 4 .9-3 2-4 2.5-.3 2.5 1.2-1.5 2.8-4.5 2.8"/>',
    wish: '<path d="M12 3.5l2.2 6.3 6.3 2.2-6.3 2.2L12 20.5l-2.2-6.3L3.5 12l6.3-2.2z"/>',
    together: '<path d="M4 6.5l5.3-2 5.4 2 5.3-2v13l-5.3 2-5.4-2-5.3 2zM9.3 4.5v13M14.7 6.5v13"/>',
    recent: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M9.5 3.5h5"/>',
    lang: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c-4.7 4.8-4.7 12.2 0 17M12 3.5c4.7 4.8 4.7 12.2 0 17"/>',
    up: '<path d="M5.5 14.5L12 8l6.5 6.5"/>',
    down: '<path d="M5.5 9.5L12 16l6.5-6.5"/>',
    back: '<path d="M9.5 6l6 6-6 6"/>',
    fold: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 14.5h17"/>',
    unfold: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M14.5 4.5v15"/>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'
  } as const;
  export type NavIconName = keyof typeof PATHS;
</script>

<script lang="ts">
  let { name, size = 24, stroke = 1.8 }: { name: NavIconName; size?: number; stroke?: number } = $props();
</script>

<svg
  viewBox="0 0 24 24"
  width={size}
  height={size}
  fill="none"
  stroke="currentColor"
  stroke-width={stroke}
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <!-- eslint-disable-next-line svelte/no-at-html-tags - the constants above, never data -->
  {@html PATHS[name]}
</svg>

<style>
  svg {
    display: block;
    flex: none;
  }
</style>
