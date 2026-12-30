/**
 * Which consent flows need the members of partner rikmas
 * (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §2.1).
 *
 *   value     — changes the rikma's value or commits it (percentages, a resource,
 *               the clock everyone signs by). Signers = `signersOf(host)`.
 *   internal  — the host's own affairs (name, links, pictures, how it presents
 *               itself, pricing). Signers = the host's members only.
 *   bilateral — between two parties; nobody else's share moves. Unchanged.
 *
 * The one place this is decided — never at a call site. `decisionScope.test.ts`
 * fails on a Decision `kind` (read from the generated GraphQL enum) that is not
 * classified here, so a kind added later cannot skip partner members silently.
 * When in doubt a kind is `value`: one more signer costs a notification (and
 * silence consents), one signer too few breaks consent.
 */

export type DecisionScope = 'value' | 'internal' | 'bilateral';

export const DECISION_KIND_SCOPE = {
  // ── value ────────────────────────────────────────────────────────────────
  archiveObject: 'value',
  editObject: 'value',
  stipendProgram: 'value',
  rikmaStake: 'value',
  /** The consent clock is the pace every signer, partners included, answers at. */
  timtoM: 'value',
  /** Dormancy decides when a commitment is released. */
  dormtoM: 'value',
  /** A new product commits the rikma's resources through its recipe. */
  pendMatana: 'value',
  /** Licensing the rikma's code is licensing an asset everyone owns a part of. */
  codeLicense: 'value',
  /** How and when the rikma's income is split is how everyone's share is paid. */
  splitRule: 'value',

  // ── internal ─────────────────────────────────────────────────────────────
  pic: 'internal',
  pubdes: 'internal',
  prides: 'internal',
  name: 'internal',
  nameKind: 'internal',
  vallueadd: 'internal',
  vallueles: 'internal',
  newFlink: 'internal',
  newWlink: 'internal',
  github: 'internal',
  discord: 'internal',
  drive: 'internal',
  twitter: 'internal',
  whatsapp: 'internal',
  address: 'internal',
  look: 'internal',
  event: 'internal',
  playbook: 'internal',
  /** Which tools the rikma's own screens show. */
  plugin: 'internal',
  /** What a member, a tool or a connected site asks: the members run them, partners do not. */
  question: 'internal',
  promotion: 'internal',
  promoPolicy: 'internal',
  fulfillmentRule: 'internal',

  // ── bilateral ────────────────────────────────────────────────────────────
  saleClaim: 'bilateral',
  /** A `stipendPledge` Decision exists only for the non-diluting (bilateral) shape. */
  stipendPledge: 'bilateral',
  shiftSwap: 'bilateral',
  dealReceipt: 'bilateral',
} as const satisfies Record<string, DecisionScope>;

/**
 * Consent flows that are not a `Decision` but count the rikma's quorum.
 * All of them move value: a new partner, a new resource, approved hours, a split.
 */
export const FLOW_SCOPE = {
  pendm: 'value',
  pmash: 'value',
  ask: 'value',
  askm: 'value',
  /** An application to bring a resource (weget). */
  maap: 'value',
  finiapruval: 'value',
  sheirutpend: 'value',
  /** Someone asks to receive the rikma's service — it commits the rikma's work. */
  askwant: 'value',
  tosplit: 'value',
} as const satisfies Record<string, DecisionScope>;

export type DecisionKind = keyof typeof DECISION_KIND_SCOPE;
export type ConsentFlow = keyof typeof FLOW_SCOPE;

/**
 * Scope of a Decision kind or a consent flow. Unknown → `value` (the safe side);
 * the coverage test is what keeps this branch unreachable for real kinds.
 */
export function scopeOf(kindOrFlow: string | null | undefined): DecisionScope {
  if (!kindOrFlow) return 'value';
  return (
    (DECISION_KIND_SCOPE as Record<string, DecisionScope>)[kindOrFlow] ??
    (FLOW_SCOPE as Record<string, DecisionScope>)[kindOrFlow] ??
    'value'
  );
}

/** Do the members of partner rikmas sign this? */
export function needsPartnerSigners(kindOrFlow: string | null | undefined): boolean {
  return scopeOf(kindOrFlow) === 'value';
}
