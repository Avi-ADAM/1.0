/**
 * The rikma's own word on its name: is it a brand, or words that describe it
 * (docs/inprogress/PLAN_UGC_TRANSLATION.md §21).
 *
 * `Project.nameKind` holds `brand` or `descriptive`; null means the rikma said
 * nothing and the translation engine decides. A Decision and the form cannot
 * tell "null" from "not asked", so there "the site decides" is a word: `auto`.
 */

export const NAME_KIND_CHOICES = ['auto', 'brand', 'descriptive'] as const;
export type NameKindChoice = (typeof NAME_KIND_CHOICES)[number];
/** As `Project.nameKind` stores it. */
export type NameKind = Exclude<NameKindChoice, 'auto'> | null;

export const isNameKindChoice = (x: unknown): x is NameKindChoice =>
  (NAME_KIND_CHOICES as readonly unknown[]).includes(x);

/** What the rikma has today, as a choice. */
export const nameKindChoice = (stored: unknown): NameKindChoice => (isNameKindChoice(stored) ? stored : 'auto');

/** A choice as it is stored. */
export const storedNameKind = (choice: NameKindChoice): NameKind => (choice === 'auto' ? null : choice);
