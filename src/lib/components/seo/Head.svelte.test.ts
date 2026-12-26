import { afterEach, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import Head from './Head.svelte';

afterEach(cleanup);

const page = { url: 'https://www.1lev1.com/gift?lang=en', title: 'Gifts', description: 'What rikmas offer' };
const tag = (selector: string) => {
  const found = document.head.querySelectorAll(selector);
  expect(found.length, selector).toBeLessThanOrEqual(1);
  return found[0]?.getAttribute('content') ?? found[0]?.getAttribute('href') ?? null;
};

it('names the page, and leaves the share card to the site without a picture', () => {
  render(Head, { props: page });
  expect(document.title).toBe('Gifts');
  expect(tag('meta[name="title"]')).toBe('Gifts');
  expect(tag('meta[name="description"]')).toBe('What rikmas offer');
  expect(tag('link[rel="canonical"]')).toBe(page.url);
  expect(tag('meta[property="og:title"]')).toBeNull();
  expect(tag('meta[name="twitter:title"]')).toBeNull();
});

it('writes a whole share card with a picture', () => {
  const image = 'https://www.1lev1.com/card.png';
  render(Head, { props: { ...page, image } });
  expect(tag('meta[property="og:url"]')).toBe(page.url);
  expect(tag('meta[property="og:title"]')).toBe('Gifts');
  expect(tag('meta[property="og:description"]')).toBe('What rikmas offer');
  expect(tag('meta[property="og:image"]')).toBe(image);
  expect(tag('meta[name="twitter:card"]')).toBe('summary_large_image');
  expect(tag('meta[name="twitter:title"]')).toBe('Gifts');
  expect(tag('meta[name="twitter:image"]')).toBe(image);
});
