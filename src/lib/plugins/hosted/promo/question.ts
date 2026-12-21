/**
 * "May this go up?" — an item of the tracker, put to the rikma's decision
 * (`proposeQuestion`). The members agree not only on yes: the day, the opening
 * line and the text are on the table with it, so whoever would write it
 * differently says how.
 *
 * What was agreed comes back through `promoPlugin.onDecision`.
 */
import type { Values } from '$lib/decision/question';
import type { Item } from './model';

/** `$t`, or anything that answers like it. */
type Say = (key: string, vars?: Record<string, unknown>) => string;

export function promoQuestion(item: Item, say: Say, link?: string) {
  return {
    title: say('promo.decide.question', { title: item.title }).slice(0, 200),
    ...(link ? { link } : {}),
    fields: [
      { key: 'plannedOn', label: say('promo.field.plannedOn'), type: 'date', value: item.plannedOn ?? null },
      { key: 'hook', label: say('promo.field.hook'), type: 'text', value: item.hook ?? null },
      { key: 'script', label: say('promo.field.script'), type: 'longText', value: item.script ?? null }
    ]
  };
}

/** The item as the rikma agreed it. One that went up meanwhile stays as it went up. */
export function agreedItem(item: Item, values: Values): Item | null {
  if (item.status === 'published' || item.status === 'archived') return null;
  const said = (v: unknown) => (typeof v === 'string' ? v : undefined);
  return { ...item, status: 'ready', plannedOn: said(values.plannedOn), hook: said(values.hook), script: said(values.script) };
}
