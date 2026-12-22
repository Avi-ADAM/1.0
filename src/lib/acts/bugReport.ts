/**
 * The "bug" template of a task (docs/inprogress/PLAN_AGENT_WORK.md, AW4): what
 * happened · what should have happened · where (page, device). It is what an
 * agent needs so as not to guess, so it is written into the act's `des` in a
 * fixed shape — no schema of its own — and read back as structure by the task
 * page and getTaskContextTool.
 *
 * Like the AW1 report: one machine tag and symbol-led lines, so it reads the
 * same in every language and carries only the member's own words.
 */

export const BUG_TAG = '[1lev1:bug]';
export const BUG_FIELD_MAX = 2000;

export interface BugReport {
  happened: string;
  expected: string;
  where: string;
}

const MARK = { happened: '🐞', expected: '🎯', where: '📍' } as const;
const clean = (s: unknown) => String(s ?? '').trim().slice(0, BUG_FIELD_MAX);

/** The description text. A field left empty is left out. */
export function formatBug(bug: Partial<BugReport>): string {
  const lines = [BUG_TAG];
  for (const key of ['happened', 'expected', 'where'] as const) {
    const v = clean(bug[key]);
    if (!v) continue;
    // A field may span lines; each continuation line is indented so it stays with its mark.
    const [first, ...rest] = v.split(/\r?\n/);
    lines.push(`${MARK[key]} ${first}`, ...rest.map((l) => `   ${l}`));
  }
  return lines.join('\n');
}

/** A description read back as a bug, or `null` for an ordinary one. */
export function parseBug(des: unknown): BugReport | null {
  if (typeof des !== 'string' || !des.startsWith(BUG_TAG)) return null;
  const out: BugReport = { happened: '', expected: '', where: '' };
  let current: keyof BugReport | null = null;
  for (const line of des.split(/\r?\n/).slice(1)) {
    const key = (Object.keys(MARK) as (keyof BugReport)[]).find((k) => line.startsWith(`${MARK[k]} `));
    if (key) {
      current = key;
      out[key] = line.slice(MARK[key].length + 1);
    } else if (current && line.trim()) {
      out[current] += `\n${line.replace(/^ {3}/, '')}`;
    }
  }
  return out;
}
