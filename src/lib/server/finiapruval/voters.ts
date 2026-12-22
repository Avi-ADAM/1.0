/**
 * Who an approval's opening notice goes to: everyone whose vote it counts —
 * the rikma's members and, since approved hours move every share, the members
 * of partner rikmas (`quorumIds`, the same door the vote itself is counted
 * through). Their silence completes the approval, so they have to be told.
 *
 * Never throws. The approval is already written when this runs: failing here
 * would tell the member their save failed and invite a second one. If the
 * partner shares cannot be read, the rikma's own members are still told.
 */
import { execFromContext } from '$lib/server/archive/exec.js';
import { quorumIds } from '$lib/server/stake/quorum';

export async function approvalVoterIds(
  context: { jwt?: unknown; fetch?: typeof fetch },
  projectId: string | number | null | undefined,
  hostMemberIds: readonly (string | number)[]
): Promise<string[]> {
  const members = hostMemberIds.map(String);
  try {
    return [...new Set(await quorumIds(execFromContext(context), projectId, members, 'finiapruval'))];
  } catch (e) {
    console.warn('[finiapruval] partner signers not read — telling the rikma members only:', e);
    return members;
  }
}
