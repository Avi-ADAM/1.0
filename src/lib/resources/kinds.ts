/**
 * How a resource is priced (`kindOf`) - the one list of what can be chosen and what may
 * still be read.
 *
 * `rent` ("for a fixed period") was one price for a whole period, which is what `total`
 * says, so it is no longer offered: what people meant by it is a price per day (a room a
 * night, a drill a day), and that is `daily`. Rows that were saved with it stay legal,
 * keep their name, and keep it as a choice while they are edited.
 */
export const RESOURCE_KINDS = ['total', 'daily', 'monthly', 'yearly', 'perUnit', 'rent'] as const;
export type ResourceKind = (typeof RESOURCE_KINDS)[number];

const OFFERED: readonly ResourceKind[] = RESOURCE_KINDS.filter((k) => k !== 'rent');

export const isResourceKind = (v: unknown): v is ResourceKind => (RESOURCE_KINDS as readonly unknown[]).includes(v);

/** The kinds a picker shows; `saved` is what the edited row already has. */
export const kindChoices = (saved?: string | null): readonly ResourceKind[] =>
  saved === 'rent' ? RESOURCE_KINDS : OFFERED;

/** A template's kind for a new resource: a retired one is one price for all of it. */
export const offeredKind = (kindOf: unknown): ResourceKind | null =>
  !isResourceKind(kindOf) ? null : kindOf === 'rent' ? 'total' : kindOf;

/** Priced by time: the price is multiplied by the days, months or years between the dates. */
export const isTimed = (kindOf: unknown): kindOf is 'daily' | 'monthly' | 'yearly' =>
  kindOf === 'daily' || kindOf === 'monthly' || kindOf === 'yearly';
