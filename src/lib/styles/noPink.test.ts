/** Business has no pink, and Personal keeps every one of its own: the two steps of no-pink.cjs. */
import { describe, expect, it } from 'vitest';
import postcss from 'postcss';
import noPink from '../../../no-pink.cjs';

const css = (text: string) => postcss([noPink.styles()]).process(text, { from: undefined }).css;
const isBlue = ([r, g, b]: number[]) => b > r && b >= g;

describe('no-pink', () => {
  it('keeps the written pink as the fallback, and its opacity', () => {
    const out = css('.a{color:#ff0092;background:linear-gradient(red,rgba(255, 0, 146, .3));fill:rgb(200 21 95 / var(--o))}');
    expect(out).toContain('color:rgb(var(--no-pink-ff0092, 255 0 146))');
    expect(out).toMatch(/linear-gradient\(red,rgb\(var\(--no-pink-ff0092, 255 0 146\) \/\s+\.3\)\)/);
    expect(out).toMatch(/rgb\(var\(--no-pink-c8155f, 200 21 95\) \/\s+var\(--o\)\)/);
    expect(out).toMatch(/:where\(html\.business\)\s*\{[^}]*--no-pink-ff0092:\s*29 78 216/);
  });

  it('turns every kind of pink to blue, a warning to red, and leaves the rest alone', () => {
    for (const pink of [[255, 0, 146], [253, 238, 244], [42, 20, 32], [244, 114, 182], [192, 38, 211]]) {
      const blue = noPink.inBusiness(pink);
      expect(isBlue(blue!.day) && isBlue(blue!.night), pink.join()).toBe(true);
    }
    expect(noPink.inBusiness([225, 29, 72])!.day[0]).toBeGreaterThan(180); // a rose red
    for (const other of [[238, 232, 170], [124, 58, 237], [220, 38, 38], [29, 78, 216], [90, 90, 92]]) {
      expect(noPink.inBusiness(other), other.join()).toBeNull();
    }
  });

  it('leaves a rule that speaks to one look, a picture, and a word inside a name', () => {
    const same = 'html.personal .a{color:#ff0092}.b{background:url("data:x#ff0092");color:var(--hotpink)}';
    expect(css(same)).toBe(same);
  });

  it('reads the drawings and inline styles of a component, never its script or its text', async () => {
    const source = `<script>let pink = '#ff0092';</script><path fill="#ff0092" stroke={pink} /><p>#ff0092</p>`;
    const done = await noPink.markup.markup!({ content: source, filename: 'x.svelte' });
    const code = done ? done.code : '';
    expect(code).toContain(`let pink = '#ff0092'`);
    expect(code).toContain('fill="rgb(var(--no-pink-ff0092, 255 0 146))" stroke={pink}');
    expect(code).toContain('<p>#ff0092</p>');
    expect(code).toContain(':global(:where(html.business)){--no-pink-ff0092:29 78 216');
  });
});
