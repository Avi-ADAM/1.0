/**
 * The charts read layercake's context, whose shape changes between major versions
 * without a build error: a renamed key draws an empty box. So each one is drawn here.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import Barb from './barb.svelte';
import StackBar from './stackBar.svelte';
import Column from '../prPr/column/main.svelte';
import Circle from '../prPr/graph/circle.svelte';

// happy-dom lays nothing out, and a chart sizes itself by its container.
beforeAll(() => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(200);
});
afterAll(() => vi.restoreAllMocks());
afterEach(cleanup);

async function draw(component: any, props: Record<string, unknown>) {
  const { container } = render(component, { props });
  await tick();
  return container;
}
const numbersOf = (els: Iterable<Element>, attr: string) => [...els].map((e) => Number(e.getAttribute(attr)));
const labels = (root: Element, axis: string) =>
  [...root.querySelectorAll(`.${axis} .tick text`)].map((e) => e.textContent?.trim());

describe('charts', () => {
  it('draws a bar for each value, longest for the largest, in name order', async () => {
    const root = await draw(Barb, { datai: [{ leb: 'now', value: '10' }, { leb: 'before', value: '40' }] });
    const bars = root.querySelectorAll('.bar-group rect');
    const [now, before] = numbersOf(bars, 'width');
    expect(before).toBeGreaterThan(0);
    expect(now / before).toBeCloseTo(0.25);
    expect(labels(root, 'y-axis')).toEqual(['before', 'now']);
    const [yNow, yBefore] = numbersOf(bars, 'y');
    expect(yBefore).toBeLessThan(yNow);
  });

  it('stacks the parts of a row side by side', async () => {
    const root = await draw(StackBar, { datai: [{ leb: 'b', one: 1, two: 3 }, { leb: 'a', one: 2, two: 2 }] });
    const bars = [...root.querySelectorAll('.bar-group rect')];
    expect(bars).toHaveLength(4);
    const [x, width] = [numbersOf(bars, 'x'), numbersOf(bars, 'width')];
    expect(x[2]).toBeCloseTo(width[0]);
    expect(width[2] / width[0]).toBeCloseTo(3);
    expect(new Set(bars.map((b) => b.getAttribute('fill'))).size).toBe(2);
    expect(labels(root, 'y-axis')).toEqual(['a', 'b']);
  });

  it('stacks columns upwards, a colour for each series', async () => {
    const root = await draw(Column, { data: [{ date: 'jan', one: 5, two: 5 }, { date: 'feb', one: 10, two: 0 }] });
    const bars = [...root.querySelectorAll('.column-group rect')];
    expect(bars).toHaveLength(4);
    const [y, height] = [numbersOf(bars, 'y'), numbersOf(bars, 'height')];
    expect(height[1]).toBeCloseTo(height[0] * 2);
    expect(y[2] + height[2]).toBeCloseTo(y[0]);
    expect(labels(root, 'x-axis')).toEqual(['jan', 'feb']);
    expect(new Set(bars.map((b) => b.getAttribute('fill'))).size).toBe(2);
  });

  it('packs a circle for each value', async () => {
    const root = await draw(Circle, { data: [{ key: 'ana', value: '30' }, { key: 'ben', value: '10' }] });
    const groups = [...root.querySelectorAll('.circle-group')].filter((g) => g.getAttribute('data-id') !== 'all');
    expect(groups.map((g) => g.querySelector('.text')?.textContent)).toEqual(['Ana', 'Ben']);
    const [ana, ben] = groups.map((g) => parseFloat((g.querySelector('.circle') as HTMLElement).style.width));
    expect(ana).toBeGreaterThan(ben);
    expect(ben).toBeGreaterThan(0);
  });
});
