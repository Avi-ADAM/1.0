/**
 * An agent's (or the site's) first draft of a plan → a session state.
 *
 * The caller refers to its own rows by `ref`; here refs become the session's
 * keys, and a ref that points nowhere is reported, not guessed. Pure.
 */

import { z } from 'zod';
import type { AssistantItem, AssistantState, ItemOrigin } from '$lib/assistant/types.js';
import { BASES, PLAN_LIMITS, WHO, type PlanMeta } from './types.js';
import { headlineRange } from './view.js';

const L = PLAN_LIMITS;
const ref = z.string().trim().min(1).max(40);
const money = z.number().min(0).max(1_000_000_000);

const RowSchema = z.object({
  ref: ref.optional().describe('Your own short id for this row, so questions can point at it.'),
  kind: z.enum(['work', 'thing']).describe('work = someone does it; thing = material, equipment, a permit fee, a rental.'),
  name: z.string().trim().min(2).max(L.label),
  note: z.string().trim().max(L.note).optional().describe('One sentence: what it includes, or why it is needed.'),
  must: z.boolean().optional().describe('false = nice to have. Default true.'),
  hours: z.number().min(0).max(100_000).optional(),
  quantity: z.number().min(0).max(1_000_000).optional(),
  low: money.optional().describe('Lowest likely cost of this whole row, in the plan currency.'),
  high: money.optional().describe('Highest likely cost. Give a range, not one number, unless a price is certain.'),
  basis: z
    .enum(BASES)
    .optional()
    .describe('What the figure rests on: guess (yours), published (on a page - pass sourceUrl), said (someone told the user), confirmed (a professional). Default guess.'),
  sourceUrl: z.string().url().max(600).optional(),
  who: z
    .enum(WHO)
    .optional()
    .describe('Who may do it: anyone; skilled; licensed = the law or safety asks for a licensed professional (electricity, gas, structure, work at height).'),
  option: z.string().trim().max(80).optional().describe('Name of the option this row belongs to. Leave out when every option needs it.'),
  waitsFor: z.array(ref).max(10).optional().describe('refs of questions that must be answered before this row is certain.')
});

const QuestionSchema = z.object({
  ref: ref.optional(),
  ask: z.string().trim().min(4).max(L.label).describe('The question, so that someone who was not in this conversation can answer it.'),
  why: z.string().trim().max(L.note).optional().describe('What the answer changes: the cost, the route, or whether it is possible.'),
  who: z.string().trim().max(80).optional().describe('Who is likely to know: "a neighbour", "the municipality".'),
  how: z.string().trim().max(L.note).optional().describe('How to find out: measure, photograph, call.'),
  must: z.boolean().optional().describe('false = good to know, blocks nothing. Default true.'),
  answeredBy: ref.optional().describe('ref of a paid row that will answer it, such as an engineer visit.')
});

export const PlanInputSchema = z.object({
  title: z.string().trim().min(2).max(L.title),
  summary: z.string().trim().max(L.summary).optional().describe('What it is for and what was assumed, in plain words.'),
  place: z.string().trim().max(80).optional().describe('Town or area only. Never a street address.'),
  currency: z.string().trim().length(3).optional().describe('ISO code of every figure in the plan. Default ILS.'),
  goBy: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('The date it should happen by, YYYY-MM-DD.'),
  options: z
    .array(z.object({ name: z.string().trim().min(1).max(80), note: z.string().trim().max(L.note).optional() }))
    .max(L.options)
    .optional()
    .describe('Different ways to do it (a ramp, a platform lift). Leave out when there is one way.'),
  rows: z.array(RowSchema).max(L.rows).optional(),
  questions: z.array(QuestionSchema).max(L.questions).optional(),
  sketch: z
    .object({ svg: z.string().min(20).max(L.svg), caption: z.string().trim().max(L.note).optional() })
    .optional()
    .describe('A simple drawing of the idea as one <svg> element with a viewBox. An idea to think with, never a construction drawing.')
});
export type PlanInput = z.infer<typeof PlanInputSchema>;

/**
 * One self-contained drawing, or null. It is only ever shown through an <img>,
 * where nothing in it can run or load; what is refused here is a drawing that
 * tries to.
 */
export function cleanSvg(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const m = /<svg[\s>][\s\S]*<\/svg>/i.exec(raw);
  if (!m || m[0].length > L.svg) return null;
  let svg = m[0];
  if (/<(script|foreignObject|iframe|image|use)\b|\son\w+\s*=|javascript:|(?:href|src)\s*=\s*["']?\s*(?:https?:)?\/\//i.test(svg)) return null;
  // Without the namespace an <img> shows nothing.
  if (!/\sxmlns\s*=/.test(svg.slice(0, svg.indexOf('>')))) svg = svg.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  return svg;
}

const drop = <T extends Record<string, unknown>>(o: T): T =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')) as T;

export type BuildResult = { ok: true; state: AssistantState; warnings: string[] } | { ok: false; message: string };

export function buildPlan(raw: unknown, origin: ItemOrigin = 'agent'): BuildResult {
  const parsed = PlanInputSchema.safeParse(raw);
  if (!parsed.success) {
    const where = parsed.error.issues.slice(0, 5).map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`);
    return { ok: false, message: `The plan is not valid - ${where.join('; ')}` };
  }
  const input = parsed.data;
  const rows = input.rows ?? [];
  const questions = input.questions ?? [];
  const warnings: string[] = [];

  // Questions first: they are what the page leads with, and rows point at them.
  const keyOf = new Map<string, string>();
  let n = 0;
  const qKeys = questions.map((q) => {
    const key = `w${++n}`;
    if (q.ref) keyOf.set(`q:${q.ref}`, key);
    return key;
  });
  const rKeys = rows.map((r) => {
    const key = `w${++n}`;
    if (r.ref) keyOf.set(`r:${r.ref}`, key);
    return key;
  });

  const optionNames = new Set((input.options ?? []).map((o) => o.name));
  const items: AssistantItem[] = [];

  questions.forEach((q, i) => {
    const answeredBy = q.answeredBy ? keyOf.get(`r:${q.answeredBy}`) : undefined;
    if (q.answeredBy && !answeredBy) warnings.push(`question "${q.ask}": no row "${q.answeredBy}"`);
    items.push({
      key: qKeys[i],
      group: 'wishQuestions',
      label: q.ask,
      status: 'kept',
      origin,
      ...(q.why ? { why: q.why } : {}),
      spec: drop({ importance: q.must === false ? 'nice' : 'must', who: q.who, how: q.how, answeredBy })
    });
  });

  rows.forEach((r, i) => {
    const waitsFor = (r.waitsFor ?? []).flatMap((x) => {
      const key = keyOf.get(`q:${x}`);
      if (!key) warnings.push(`row "${r.name}": no question "${x}"`);
      return key ? [key] : [];
    });
    if (r.option && !optionNames.has(r.option)) warnings.push(`row "${r.name}": no option "${r.option}", so it counts for every option`);
    items.push({
      key: rKeys[i],
      group: r.kind === 'work' ? 'wishMissions' : 'wishResources',
      label: r.name,
      status: 'kept',
      origin,
      ...(r.note ? { why: r.note } : {}),
      spec: drop({
        importance: r.must === false ? 'nice' : 'must',
        hoursEst: r.hours,
        quantityEst: r.quantity,
        low: r.low,
        high: r.high,
        basis: r.low !== undefined || r.high !== undefined ? (r.basis ?? 'guess') : undefined,
        sourceUrl: r.sourceUrl,
        who: r.who,
        option: r.option && optionNames.has(r.option) ? r.option : undefined,
        waitsFor: waitsFor.length ? waitsFor : undefined
      })
    });
  });

  let sketch: PlanMeta['sketch'];
  if (input.sketch) {
    const svg = cleanSvg(input.sketch.svg);
    if (svg) sketch = drop({ svg, caption: input.sketch.caption });
    else warnings.push('the sketch was left out: send one plain <svg> with no scripts, images or outside links');
  }

  const plan: PlanMeta = drop({
    v: 1 as const,
    summary: input.summary,
    options: input.options?.length ? input.options.map((o) => drop(o)) : undefined,
    sketch
  });
  const state: AssistantState = {
    items,
    fields: drop({ title: input.title, place: input.place, currency: (input.currency ?? 'ILS').toUpperCase(), dateTo: input.goBy }),
    plan
  };
  const first = headlineRange(state);
  if (first) plan.first = first;
  return { ok: true, state, warnings };
}
