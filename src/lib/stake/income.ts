/**
 * The structured `note` of a stake-income Sale — what a rikma received from a
 * rikma it is a partner in (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §1.3), the same
 * convention as `parseSiteShareNote` and `parseDonationNote`.
 *
 *   stake-income [· from_project=<id>] [· from="<name>"] [· tosplit=<id>]
 *                [· haluka=<id>] [· paid=<n> <CUR>]
 *
 * `paid` is what arrived, in the host's currency; the Sale's own `in` is the
 * same money in the partner's. `haluka` is the transfer it records, and what
 * makes a second record of one transfer impossible to miss.
 *
 * The note is a record, not text for people: always render the parsed fields.
 */

const MARKER = 'stake-income';

export type StakeIncomeNote = {
  /** The host rikma the money came from. */
  fromProjectId: string | null;
  /** Its name on the day of the transfer. */
  fromName: string | null;
  tosplitId: string | null;
  halukaId: string | null;
  /** What was received, in the host's currency. */
  paid: number | null;
  currency: string | null;
  raw: string;
};

export function buildStakeIncomeNote(input: {
  fromProjectId: string | number;
  fromName?: string | null;
  tosplitId?: string | number | null;
  halukaId: string | number;
  paid: number;
  currency?: string | null;
}): string {
  const name = input.fromName?.trim().replace(/"/g, "'");
  return [
    MARKER,
    `from_project=${input.fromProjectId}`,
    name ? `from="${name}"` : null,
    input.tosplitId != null && input.tosplitId !== '' ? `tosplit=${input.tosplitId}` : null,
    `haluka=${input.halukaId}`,
    `paid=${input.paid}${input.currency ? ` ${input.currency}` : ''}`
  ]
    .filter(Boolean)
    .join(' · ');
}

/** The parsed note, or null when this is not a stake-income note. */
export function parseStakeIncomeNote(note: string | null | undefined): StakeIncomeNote | null {
  if (typeof note !== 'string') return null;
  const raw = note.trim();
  if (raw !== MARKER && !raw.startsWith(`${MARKER} ·`)) return null;

  const out: StakeIncomeNote = {
    fromProjectId: null,
    fromName: null,
    tosplitId: null,
    halukaId: null,
    paid: null,
    currency: null,
    raw
  };
  // The quoted name first: it is a rikma's own text and may hold the separator.
  let rest = raw;
  const name = rest.match(/from="([^"]*)"/);
  if (name) {
    out.fromName = name[1] || null;
    rest = rest.replace(name[0], '');
  }
  for (const part of rest.split('·')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const value = part.slice(eq + 1).trim();
    switch (part.slice(0, eq).trim()) {
      case 'from_project':
        out.fromProjectId = value || null;
        break;
      case 'tosplit':
        out.tosplitId = value || null;
        break;
      case 'haluka':
        out.halukaId = value || null;
        break;
      case 'paid': {
        const [amount, currency] = value.split(/\s+/);
        const n = Number(amount);
        out.paid = amount && Number.isFinite(n) ? n : null;
        out.currency = currency || null;
        break;
      }
    }
  }
  return out;
}

export const isStakeIncomeNote = (note: string | null | undefined): boolean => parseStakeIncomeNote(note) !== null;
