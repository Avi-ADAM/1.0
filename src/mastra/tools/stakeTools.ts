/**
 * "What do I own here" for an outside agent — PLAN_MCP_PARTNER_INTEGRATION P0.7.
 *
 * Every share comes from `memberShares` (src/lib/revenue/memberShares.ts) — the
 * same function the split page and the sales page's split preview run, fed
 * the same rows (qid getProjectFinancials: finished missions, received
 * resources, CONFIRMED stipend payments). Nothing is recomputed here; the tool
 * only lists, next to each member's percentage, what it is made of.
 *
 * Next to a share stands how much of its value earlier splits covered and how
 * much is still missing: a split covers that first, and the percent is of what
 * is left (`coveredNow`).
 *
 * Members only: the manifest entry is `project: 'member'`, so the guard refuses
 * any rikma the key's owner is not in before this runs. No sales or split
 * figures yet — that is P1.6, with the effective-sale rule.
 */

import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { getMcpContext } from '../../lib/server/mcpContext.js';
import { HOUR_RISK_NOTE, hourTerms } from '../lib/riskTerms';
import { memberShares, partnersIn } from '../../lib/revenue/memberShares';
import { coverKeyOf, coverLine } from '../../lib/revenue/coverView';
import { coveredNow, SPLIT_RULE, type Covered } from '../lib/coveredNow';

const SITE = 'https://www.1lev1.com';
const rows = (rel: any): any[] => (Array.isArray(rel?.data) ? rel.data : []);
const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const ownerOf = (node: any): string | null => {
  const id = node?.attributes?.users_permissions_user?.data?.id;
  return id != null ? String(id) : null;
};
const rikmaOf = (node: any): string | null => {
  const id = node?.attributes?.owner_project?.data?.id;
  return id != null ? String(id) : null;
};
const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Pure: the two qid payloads → each member's share and what stands behind it.
 * `peopleData` is getProjectPeopleAndRoles, `financialsData` getProjectFinancials.
 */
export function shapeStake(peopleData: any, financialsData: any, callerId: string, covered: Covered = null) {
  const project = peopleData?.project?.data;
  const users = rows(project?.attributes?.user_1s);
  const fin = financialsData?.project?.data?.attributes ?? {};
  const fmiData = rows(fin.finnished_missions);
  const rikmashes = rows(fin.rikmashes);
  const stipendPayments = rows(fin.stipend_payments);

  const { net, rows: shares, partnerRows, others } = memberShares({
    users,
    fmiData,
    rikmashes,
    stipendPayments,
    partners: partnersIn(rikmashes)
  });

  /** Covered and still missing, where the rikma covers first and it could be read. */
  const coverOf = (m: { uid: string | number; rikmaId?: string }, value: number) => {
    if (!covered || covered === 'unread') return {};
    const line = coverLine(value, covered[coverKeyOf(m)]);
    return { covered: round2(line.before), uncovered: round2(line.missing) };
  };

  const riskOf = (f: any) => {
    const { riskPerHour } = hourTerms(f.attributes?.mesimabetahalich?.data?.attributes);
    return riskPerHour ? { riskPerHour } : {};
  };

  const members = shares.map((s) => {
    const uid = String(s.uid);
    const missions = fmiData
      .filter((f) => ownerOf(f) === uid)
      .map((f) => ({
        name: text(f.attributes?.missionName),
        hours: Number(f.attributes?.noofhours) || 0,
        hourlyRate: Number(f.attributes?.perhour) || 0,
        // The finished row keeps the whole rate; what of it was for the risk is on the mission it came from.
        ...riskOf(f),
        value: Number(f.attributes?.total) || 0
      }));
    const resources = rikmashes
      // A resource of a partner rikma is counted for that rikma, below.
      .filter((r) => ownerOf(r) === uid && rikmaOf(r) == null)
      .map((r) => ({ name: text(r.attributes?.name), value: Number(r.attributes?.total) || 0 }));
    return {
      userId: uid,
      username: s.username,
      isYou: uid === String(callerId),
      sharePercent: round2(s.p),
      value: round2(s.total),
      ...coverOf(s, s.total),
      approvedHours: round2(missions.reduce((t, m) => t + m.hours, 0)),
      finishedMissions: missions,
      resources
    };
  });

  const you = members.find((m) => m.isYou) ?? null;
  return {
    rikmaId: project?.id ? String(project.id) : null,
    rikmaName: text(project?.attributes?.projectName),
    totalValue: round2(net),
    // Value held by people who are no longer members still counts in the total,
    // so the members' shares sum to less than 100% by exactly this much.
    formerMembersValue: round2(others),
    you: you
      ? { sharePercent: you.sharePercent, value: you.value, ...coverOf({ uid: you.userId }, you.value), approvedHours: you.approvedHours }
      : null,
    members,
    // Rikmas that brought a resource here and hold a share of their own.
    partnerRikmas: partnerRows.map((r) => ({
      rikmaId: String(r.pid),
      name: r.projectName,
      sharePercent: round2(r.p),
      value: round2(r.total),
      ...coverOf({ uid: '', rikmaId: String(r.pid) }, r.total),
      resources: rikmashes
        .filter((x) => rikmaOf(x) === String(r.pid))
        .map((x) => ({ name: text(x.attributes?.name), value: Number(x.attributes?.total) || 0 }))
    }))
  };
}

export const getMyStakeTool = createTool({
  id: 'getMyStake',
  description:
    HOUR_RISK_NOTE + ' ' +
    "The user's share in one of their rikmas, and every member's share, exactly as the rikma's split page computes " +
    'them: value from finished missions (approved hours x rate), resources the rikma received, and confirmed ' +
    'stipend payments - with the missions and resources behind each share. `covered` is how much of that value ' +
    'earlier splits already paid back, `uncovered` what the next split covers first; sharePercent is the part of ' +
    'the surplus beyond that. Members only. Read-only; it shows no sales figures.',
  inputSchema: z.object({
    projectId: z.string().min(1).describe('The rikma id (findUserProjectsTool).')
  }),
  execute: async ({ projectId }) => {
    const ctx = getMcpContext();
    if (!ctx?.userId) return { success: false, message: 'Not authenticated.' };
    try {
      const { strapiClient } = await import('../../lib/server/actions/index.js');
      const [people, financials, covered] = await Promise.all([
        strapiClient.execute('getProjectPeopleAndRoles', { pid: String(projectId) }, undefined, ctx.fetchInstance),
        strapiClient.execute('getProjectFinancials', { pid: String(projectId) }, undefined, ctx.fetchInstance),
        coveredNow(String(projectId), ctx.fetchInstance)
      ]);
      if (!people?.data?.project?.data) {
        return { success: false, message: `Rikma ${projectId} was not found.` };
      }
      const stake = shapeStake(people.data, financials?.data, ctx.userId, covered);
      return {
        success: true,
        ...stake,
        ...(covered === 'unread' ? { unavailable: ['covered', 'uncovered'] } : covered ? { splitRule: SPLIT_RULE } : {}),
        currencyNote: "Values are in the rikma's own currency.",
        splitPageUrl: `${SITE}/moach/${projectId}/split`
      };
    } catch (error) {
      console.error('[getMyStake] failed:', error);
      return { success: false, message: 'Could not read the shares right now. Try again shortly.' };
    }
  }
});
