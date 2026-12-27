/** What on the open page can be reported, and where a report about content starts from it. */
import { picked, startPicking, type PickedTarget } from './state.svelte.js';
import { parseTarget } from './targets.js';

const MARK = '[data-report]';

/** What the thing is called on the page: its heading, or how it begins. */
function nameOf(el: Element): string {
  const said =
    el.getAttribute('data-report-name') ||
    el.querySelector('h1, h2, h3, h4')?.textContent ||
    el.getAttribute('aria-label') ||
    el.getAttribute('title') ||
    el.textContent ||
    '';
  return said.replace(/\s+/g, ' ').trim().slice(0, 90);
}

function targetIn(el: Element | null): PickedTarget | null {
  const target = parseTarget(el?.getAttribute('data-report'));
  return target && el ? { ...target, name: nameOf(el) } : null;
}

/** The marked thing around a click. The innermost: a product inside a rikma's page is the product. */
export const targetAt = (node: EventTarget | null): PickedTarget | null =>
  node instanceof Element ? targetIn(node.closest(MARK)) : null;

/** Each thing once, in the order of the page. */
export function targetsOnPage(root: ParentNode = document): PickedTarget[] {
  const found = new Map<string, PickedTarget>();
  for (const el of root.querySelectorAll(MARK)) {
    const t = targetIn(el);
    if (t && !found.has(`${t.type}:${t.id}`)) found.set(`${t.type}:${t.id}`, t);
  }
  return [...found.values()];
}

/**
 * A page about one thing starts with it chosen. A page with several is pointed at. A page with
 * nothing marked goes straight to the words, so a report can be sent from anywhere.
 */
export function startContentReport(): void {
  const whole = targetIn(document.querySelector('[data-report-whole]'));
  if (whole) picked(whole);
  else if (document.querySelector(MARK)) startPicking();
  else picked(null);
}
