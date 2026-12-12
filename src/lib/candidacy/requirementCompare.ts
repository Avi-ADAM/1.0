/**
 * What a candidacy card shows for one requirement axis (skills, roles or
 * work-ways): what the mission asked for against what the candidate holds.
 *
 * - `hidden`      — nothing asked and nothing held: the card shows no box at all.
 * - `notRequired` — nothing asked, but the candidate brings some: shown muted,
 *                   as information, never as a gap.
 * - `compare`     — something was asked: matched / missing / extra, and
 *                   `noneHeld` when the candidate holds none of what was asked,
 *                   so the card can say so instead of rendering an empty row.
 */
export type RequirementMode = 'hidden' | 'notRequired' | 'compare';

export interface RequirementComparison {
  mode: RequirementMode;
  matched: string[];
  missing: string[];
  extra: string[];
  noneHeld: boolean;
}

function clean(list: readonly (string | null | undefined)[] | null | undefined): string[] {
  const out: string[] = [];
  for (const v of list ?? []) {
    const s = typeof v === 'string' ? v.trim() : '';
    if (s && !out.includes(s)) out.push(s);
  }
  return out;
}

export function compareRequirement(
  requiredIn: readonly (string | null | undefined)[] | null | undefined,
  heldIn: readonly (string | null | undefined)[] | null | undefined
): RequirementComparison {
  const required = clean(requiredIn);
  const held = clean(heldIn);
  if (required.length === 0) {
    return {
      mode: held.length === 0 ? 'hidden' : 'notRequired',
      matched: [],
      missing: [],
      extra: held,
      noneHeld: false
    };
  }
  const matched = required.filter((r) => held.includes(r));
  return {
    mode: 'compare',
    matched,
    missing: required.filter((r) => !held.includes(r)),
    extra: held.filter((h) => !required.includes(h)),
    noneHeld: matched.length === 0
  };
}
