import { cleanup, render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';

// A browser with no WebGL: threlte's canvas throws while it mounts.
vi.mock('@threlte/core', async () => ({ Canvas: (await import('./ThrowingCanvas.test.svelte')).default }));

import SafeCanvas from './SafeCanvas.svelte';

afterEach(cleanup);

describe('SafeCanvas', () => {
  it('draws nothing, and does not take the page down, where the scene cannot start', async () => {
    const children = createRawSnippet(() => ({ render: () => '<i>scene</i>' }));
    const { container } = render(SafeCanvas, { props: { children } });
    await new Promise((r) => setTimeout(r));
    expect(container.querySelector('canvas')).toBeNull();
    expect(container.textContent).toBe('');
  });
});
