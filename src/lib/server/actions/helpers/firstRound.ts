/**
 * The first round of a resource candidacy (`Askm`): the terms the giver applied on,
 * when they are not the ones the rikma published. It is written at round 0, beside the
 * application itself, so a yes to the application is a yes to these terms and nothing
 * else (nego/negoGate.ts).
 *
 * An application whose round could not be written would stand on the rikma's terms, which
 * its giver did not ask for — so it is taken back, and the error goes up.
 */

import { normalizeLocationInput } from '../configs/actionUtils.js';

type Run = (qid: string, vars: Record<string, unknown>) => Promise<unknown>;

export async function writeFirstRound(
  run: Run,
  p: {
    askmId: string;
    openMashaabimId: string;
    userId: string;
    /** 'project' when the giver is already a member of the rikma. */
    proposedBy: 'project' | 'candidate';
    values: Record<string, any>;
    at: string;
    /** The application was opened by this very request, so a failure takes it back. */
    undoOnFailure?: boolean;
  }
): Promise<void> {
  const v = p.values;
  const loc = normalizeLocationInput(v.location);
  try {
    await run('negoCreateNegoMashRound', {
      publishedAt: p.at,
      userId: p.userId,
      open_mashaabim: p.openMashaabimId,
      askm: p.askmId,
      ordern: 0,
      proposedBy: p.proposedBy,
      status: 'proposed',
      isOriginal: false,
      name: v.name ?? null,
      descrip: v.descrip ?? null,
      spnot: v.spnot ?? null,
      easy: v.easy ?? null,
      hm: v.hm ?? null,
      price: v.price ?? null,
      kindOf: v.kindOf ?? null,
      sqadualed: v.sqadualed ?? null,
      sqadualedf: v.sqadualedf ?? null,
      linkto: v.linkto ?? null,
      location: loc ? [loc] : []
    });
  } catch (e) {
    if (p.undoOnFailure) {
      await run('131bArchiveAskm', { id: p.askmId }).catch((err) =>
        console.error('[firstRound] an application without its round could not be taken back:', p.askmId, err)
      );
    }
    throw e;
  }
}
