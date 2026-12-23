/**
 * The content model the data engine works from: which tables exist, which
 * fields each has, and where every relation is stored. Generated from the
 * Strapi repo by `npm run data:model` — never edited by hand.
 *
 * Everything in `$lib/dataLayer` is free of `$app`, env, `pg` and Node, so the
 * same engine can answer from Postgres on the server and from a local SQL
 * database on a member's device (docs/inprogress/PLAN_OWN_DATA_LAYER.md §5).
 */
import raw from './model.generated.json';

export type ScalarType =
  | 'string' | 'text' | 'richtext' | 'email' | 'uid' | 'enumeration' | 'customField'
  | 'integer' | 'biginteger' | 'decimal' | 'float' | 'boolean'
  | 'date' | 'time' | 'datetime' | 'json' | 'blocks';

export type ScalarAttr = { t: ScalarType; c: string };
export type RelationAttr = {
  t: 'relation'; of: string; many: boolean;
  /** The link table: `from` holds this row's id, `to` the other's, `ord` the order. */
  link: string; from: string; to: string; ord: string | null;
};
export type ComponentAttr = { t: 'component'; of: string; many: boolean };
export type MediaAttr = { t: 'media'; of: string; many: boolean };
export type Attr = ScalarAttr | RelationAttr | ComponentAttr | MediaAttr;

export type Model = {
  uid: string;
  table: string;
  type: string;
  component?: boolean;
  /** Draft & publish: a row with no `published_at` is a draft. */
  dp?: boolean;
  i18n?: boolean;
  single?: boolean;
  one?: string;
  many?: string;
  attrs: Record<string, Attr>;
};

export const MODELS = new Map<string, Model>();
/** GraphQL root field → its model, and whether it reads one row or a list. */
export const ROOTS = new Map<string, { model: Model; many: boolean }>();

for (const [uid, m] of Object.entries(raw as unknown as Record<string, Omit<Model, 'uid'>>)) {
  const model: Model = { uid, ...m };
  MODELS.set(uid, model);
  if (model.one) ROOTS.set(model.one, { model, many: false });
  if (model.many) ROOTS.set(model.many, { model, many: true });
}

export function modelOf(uid: string): Model {
  const m = MODELS.get(uid);
  if (!m) throw new Error(`Unknown model ${uid}`);
  return m;
}

export const isScalar = (a: Attr): a is ScalarAttr => 'c' in a;
