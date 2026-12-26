import { expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import ShareLink from './ShareLink.svelte';

// happy-dom rejects the animation Svelte cancels when the menu is removed.
vi.mock('svelte/transition', () => ({ fly: () => ({ duration: 0 }) }));

it('draws the QR code itself, so no outside service learns what is shared', async () => {
  const { container, getByText } = render(ShareLink, { props: { path: '/gift/7', title: 'A gift' } });
  await fireEvent.click(getByText('Open Share menu'));
  await fireEvent.click(getByText(/QR/));
  expect(container.querySelector('.qr-panel img')?.getAttribute('src')).toMatch(/^data:image\/gif;base64,/);
});
