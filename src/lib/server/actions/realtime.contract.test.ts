/**
 * Ratchet: every writing action says what it changed (`ActionConfig.realtime`,
 * docs/done/PLAN_REALTIME_MIGRATION.md §3.5), so every screen that shows it can
 * follow without a reload.
 *
 * Every writing action declares it. The legacy allowlist emptied with R4
 * (2026-10-11) and is gone, so a new action without `realtime` fails. READ_ONLY
 * actions change nothing anyone else sees; adding one there is a claim, so keep
 * it honest. An action that writes but leaves nothing for an open screen to
 * follow says so: `realtime: { scopes: () => [] }` and a comment why.
 */

import { describe, it, expect } from 'vitest';
import { actionRegistry } from './registry.js';
import './configs/index.js';

const READ_ONLY = new Set([
  'checkRikmaSlug',
  'ensureHalukaForum',
  'ensurePersonalRikma',
  'ensureProcessForum',
  'ensureProjectForum',
  'ensureRatsonProposalForum',
  'ensureSheirutForum',
  'ensureSheirutpendForum',
  'ensureStageForum',
  'ensureVoteForum',
  'fetchExternalOffers',
  'getAssistantSession',
  'getDealDue',
  'getDecisionDetails',
  'getForumThread',
  'getForumTypingTicket',
  'getMissionForEdit',
  'getOpenSiteShareDecisions',
  'getPendmShiftPlan',
  'getPlatformProject',
  'getRikmaSplitsArchive',
  'getSplitCover',
  'getRikmaMissing',
  'getSplitCalendar',
  'getRikmaStakes',
  'getStakeIncome',
  'getSheirutpendQuote',
  'getShiftWork',
  'getFulfillmentWork',
  'getSiteShareAggregate',
  'getSiteShareArchive',
  'getSiteShareDecision',
  'getSiteSharePayables',
  'getStipendOverview',
  'getTransfer',
  'listPluginRecords',
  'getStipendWork',
  'getSubjectTimeline',
  'getMyApplications',
  'getUserForums',
  // One call to the member's own AI provider; stores nothing (PLAN_OWN_AI_KEY).
  'testOwnAiKey',
  // The member's own opportunity box, read (PLAN_DISCOVERY_NETWORK stage 2).
  'listMyOpportunities',
  // Reads a public web page for a link being added; stores nothing.
  'previewLink',
  'getDiscoveryPrefs',
  // Members finding members, read (stage 4). The draft writes nothing either.
  'getPeopleForMe',
  'getMyInviteTargets',
  'getInvitablePerson',
  'draftPartnerInvite',
  // Write nothing: they exist for the notification they send.
  'githubIssueClosed',
  'githubWorkClaimable',
  'notifyEventRegistrations',
  'loadCatalog',
  'previewArchiveMembership',
  'taskIssueRepos',
]);

const all = [...actionRegistry.values()];

describe('every writing action publishes what it changed', () => {
  it('no new writing action without realtime', () => {
    const fresh = all
      .filter((c) => !c.realtime && !READ_ONLY.has(c.key))
      .map((c) => c.key);
    expect(fresh, 'declare realtime.scopes (or, if it changes nothing shared, add it to READ_ONLY)').toEqual([]);
  });

  it('a read-only action declares nothing', () => {
    const odd = all.filter((c) => c.realtime && READ_ONLY.has(c.key)).map((c) => c.key);
    expect(odd, 'an action that publishes changes is not read-only').toEqual([]);
  });

  it('READ_ONLY names only registered actions', () => {
    const keys = new Set(all.map((c) => c.key));
    const stale = [...READ_ONLY].filter((k) => !keys.has(k));
    expect(stale, 'remove actions that no longer exist').toEqual([]);
  });
});
