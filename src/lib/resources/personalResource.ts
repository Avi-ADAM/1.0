/**
 * A resource a person adds to their own profile (`Sp`): what a template from the
 * shared catalog (`mashaabim`) can complete in the form, and what is sent.
 *
 * The person only describes the thing. Whether the catalog already knows it is our
 * concern: a known one is offered as a template, an unknown one is just created, and
 * the server ties either to a catalog row (`createPersonalResource`), because that row
 * is what the matching engine looks for.
 */
import { plainText } from '$lib/wish/plainText';
import { RESOURCE_KINDS, isTimed, offeredKind, type ResourceKind } from './kinds';
import type { ResourcePicture } from './pictures';

export { RESOURCE_KINDS, type ResourceKind };

export const OFFER_SCOPES = ['rikma', 'both', 'customers'] as const;
export type OfferScope = (typeof OFFER_SCOPES)[number];

export type ResourceTemplate = {
  id: string;
  name: string;
  /** The name as it was typed, when `name` is its translation. */
  baseName?: string;
  descrip: string;
  kindOf: ResourceKind | null;
  price: number;
  linkto: string;
};

/** The form as the person sees it. A cleared number field reads back as null. */
export type PersonalResourceForm = {
  name: string;
  descrip: string;
  kindOf: ResourceKind;
  price: number | null;
  myp: number | null;
  quantity: number | null;
  linkto: string;
  spnot: string;
  /** `YYYY-MM-DD`, or empty */
  start: string;
  end: string;
  offerScope: OfferScope;
  /** The main one first. */
  pictures: ResourcePicture[];
};

export const emptyForm = (): PersonalResourceForm => ({
  name: '',
  descrip: '',
  kindOf: 'total',
  price: null,
  myp: null,
  quantity: 1,
  linkto: '',
  spnot: '',
  start: '',
  end: '',
  offerScope: 'rikma',
  pictures: []
});

export const isPublicScope = (scope: OfferScope): boolean => scope !== 'rikma';

/** The kinds that run over time (or once did), so "from when to when" means something. */
export const hasPeriod = (kindOf: string): boolean =>
  isTimed(kindOf) || kindOf === 'rent';

export const normalizeName = (value: unknown): string =>
  String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase();

/** The catalog rows of `loadCatalog`, in the reader's language where the row has it. */
export function readTemplates(rows: any[] | null | undefined, lang: string): ResourceTemplate[] {
  return (rows ?? [])
    .map((row) => {
      const a = row?.attributes ?? {};
      const said = (a.localizations?.data ?? []).map((l: any) => l?.attributes ?? {});
      const loc = said.find((l: any) => l.locale === lang) ?? {};
      return {
        id: String(row?.id ?? ''),
        name: String(loc.name || a.name || '').trim(),
        ...(typeof a.baseName === 'string' ? { baseName: a.baseName.trim() } : {}),
        // A template made in a rikma's form keeps its description as rich text.
        descrip: plainText(loc.descrip || a.descrip),
        kindOf: offeredKind(a.kindOf),
        price: Number(a.price) > 0 ? Number(a.price) : 0,
        linkto: String(a.linkto ?? '').trim()
      };
    })
    .filter((tpl) => tpl.id && tpl.name);
}

export function exactTemplate(name: string, templates: ResourceTemplate[]): ResourceTemplate | null {
  const wanted = normalizeName(name);
  if (!wanted) return null;
  return (
    templates.find((tpl) => normalizeName(tpl.name) === wanted) ??
    templates.find((tpl) => normalizeName(tpl.baseName) === wanted) ??
    null
  );
}

/** What to show under the name while it is typed: the closest first, never the whole catalog. */
export function suggestTemplates(name: string, templates: ResourceTemplate[], max = 5): ResourceTemplate[] {
  const wanted = normalizeName(name);
  if (wanted.length < 2) return [];
  const rank = (tpl: ResourceTemplate): number => {
    const known = normalizeName(tpl.name);
    if (known === wanted) return 0;
    if (known.startsWith(wanted)) return 1;
    if (known.includes(` ${wanted}`)) return 2;
    if (known.includes(wanted)) return 3;
    // "Epson projector" still finds "projector".
    if (known.length >= 3 && ` ${wanted} `.includes(` ${known} `)) return 4;
    return -1;
  };
  return templates
    .map((tpl) => ({ tpl, at: rank(tpl) }))
    .filter((x) => x.at >= 0)
    .sort((a, b) => a.at - b.at || a.tpl.name.length - b.tpl.name.length)
    .slice(0, max)
    .map((x) => x.tpl);
}

export type TemplateFill = Partial<Pick<PersonalResourceForm, 'descrip' | 'kindOf' | 'price' | 'linkto'>>;

/**
 * What a template would complete: only what the person has not said. The kind of price
 * always has a value in the form, so it counts as said once they touched it.
 */
export function templateFill(
  tpl: ResourceTemplate,
  form: PersonalResourceForm,
  said: { kindOf?: boolean } = {}
): TemplateFill {
  const fill: TemplateFill = {};
  if (tpl.descrip && !form.descrip.trim()) fill.descrip = tpl.descrip;
  if (tpl.kindOf && !said.kindOf && tpl.kindOf !== form.kindOf) fill.kindOf = tpl.kindOf;
  if (tpl.price > 0 && !(Number(form.price) > 0)) fill.price = tpl.price;
  if (tpl.linkto && !form.linkto.trim()) fill.linkto = tpl.linkto;
  return fill;
}

export type FormProblem = 'name' | 'price' | 'dates';

/** What stops the form from being sent. */
export function formProblems(form: PersonalResourceForm): FormProblem[] {
  const problems: FormProblem[] = [];
  if (!form.name.trim()) problems.push('name');
  if (isPublicScope(form.offerScope) && !(Number(form.price) > 0)) problems.push('price');
  if (hasPeriod(form.kindOf) && form.start && form.end && form.end < form.start) problems.push('dates');
  return problems;
}

const isoDay = (day: string): string | undefined => {
  const at = day ? new Date(day) : null;
  return at && !Number.isNaN(at.getTime()) ? at.toISOString() : undefined;
};

/** The parameters of the `createPersonalResource` action. */
export function toActionParams(form: PersonalResourceForm, templateId: string | null) {
  const price = Math.max(0, Number(form.price) || 0);
  const period = hasPeriod(form.kindOf);
  return {
    name: form.name.trim(),
    descrip: form.descrip.trim(),
    kindOf: form.kindOf,
    quantity: form.kindOf === 'perUnit' ? Math.max(1, Number(form.quantity) || 1) : 1,
    price,
    // Never asked of someone who only sells: what it is worth in a rikma is its price.
    myp: form.offerScope === 'customers' ? price : Math.max(0, Number(form.myp ?? form.price) || 0),
    linkto: form.linkto.trim(),
    spnot: form.spnot.trim(),
    startDate: period ? isoDay(form.start) : undefined,
    endDate: period ? isoDay(form.end) : undefined,
    offerScope: form.offerScope,
    mashaabimId: templateId ?? undefined,
    picIds: form.pictures.length ? form.pictures.map((p) => p.id) : undefined
  };
}
