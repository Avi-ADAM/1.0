/**
 * The manifest is the MCP exposure list. These checks make a forgotten guard a
 * CI failure instead of a production IDOR — the reason the manifest exists.
 */
import { describe, expect, it } from 'vitest';
import {
  MCP_TOOL_MANIFEST,
  MCP_DOCS_URL,
  tierAllowed,
  MCP_WRITE_SCOPE,
  MCP_READ_SCOPE,
  mcpAnnotations,
  mcpDescription
} from './toolManifest';
import { mcpKeyAccess, integrationAllows, personalAllows, PERSONAL_CAPABILITIES } from './keyAccess';

const TIERS = ['read', 'prepare', 'selfWrite', 'rikmaWrite', 'consentWrite', 'communicate', 'sharedWrite'];

/** Top-level input field names of a tool's zod object schema. */
function inputFields(tool: any): string[] {
  const schema = tool?.inputSchema;
  const shape = typeof schema?.shape === 'function' ? schema.shape() : schema?.shape;
  return shape ? Object.keys(shape) : [];
}

describe('MCP tool manifest', () => {
  const entries = Object.entries(MCP_TOOL_MANIFEST);

  it('every entry has a tool and a known tier', () => {
    for (const [name, entry] of entries) {
      expect(entry.tool, `${name}: tool`).toBeTruthy();
      expect(TIERS, `${name}: tier`).toContain(entry.tier);
    }
  });

  it('every tool that takes a projectId says how it is guarded', () => {
    for (const [name, entry] of entries) {
      if (!inputFields(entry.tool).includes('projectId')) continue;
      expect(entry.project, `${name} takes projectId but has no project policy`).toBeDefined();
    }
  });

  it('every tool that takes a missionId says how it is guarded', () => {
    for (const [name, entry] of entries) {
      if (!inputFields(entry.tool).includes('missionId')) continue;
      expect(entry.mission, `${name} takes missionId but has no mission policy`).toBeDefined();
    }
  });

  it('every write names a rikma or mission guard', () => {
    // draftWish creates a wish on the caller's own account; posting is gated by
    // the forum's own participant rule plus forumAllowedByKey inside the tool.
    // Neither names a rikma in its input, so there is nothing for the wrapper to gate.
    // The assistant list tools touch only the caller's own session, profile,
    // wish (owner-checked in the action) and their own declined list.
    const OWN_RECORD_ONLY = [
      'draftWishTool',
      // Links onto the caller's own wish; the action checks its owner (A7).
      'saveWishWebOffersTool',
      'postConversationMessageTool',
      'startAssistantTool',
      'reviseAssistantTool',
      'applyAssistantTool',
      'dismissOfferTool',
      // An opportunity the caller's own agent found goes into the caller's own
      // private box (importedBy = key owner, set in the tool); it names no rikma
      // and reaches nobody (PLAN_DISCOVERY_NETWORK §6.2).
      'submitOpportunityTool',
      // The caller's own candidacy, usually in a rikma they are not in yet: the
      // rikma comes from the opening, and the tool checks the key scope itself
      // (joinLoopTools.test.ts "outside the key scope").
      'applyToMissionTool',
      // Taking that candidacy back: the action checks the candidate from the row.
      'withdrawCandidacyTool',
      // A task is named by its id: the tool reads its rikma and checks the key
      // scope itself, and the reportTask action checks the caller is its assignee
      // and a member of that rikma (PLAN_AGENT_WORK AW1).
      'reportTaskTool',
      // Growth Agent: no projectId input — the rikma is GROWTH_PROJECT_ID. Each
      // tool checks the key scope on it and the operator rule itself, and every
      // write is a growth* action with its own operator rule (growthTools.ts).
      'growthSaveBusinessTool',
      'growthImportCsvTool',
      'growthLogTool',
      'growthSetStageTool',
      'growthCheckActiveTool',
      // The consensus site: a discussion belongs to people, not to a rikma. The
      // tools are personal, the access rule is discussionAccess, and the author
      // is the key's owner (consensusDiscussion actions).
      'createConsensusDiscussionTool',
      'addConsensusOpinionTool',
      'addConsensusIssueTool'
    ];
    for (const [name, entry] of entries) {
      if (entry.tier === 'read' || entry.tier === 'prepare') continue;
      if (OWN_RECORD_ONLY.includes(name)) continue;
      expect(entry.project ?? entry.mission, `${name} writes without a project/mission guard`).toBeDefined();
    }
  });

  it('every entry has a unique title for the annotations', () => {
    const titles = entries.map(([name, entry]) => {
      expect(entry.title?.trim(), `${name}: title`).toBeTruthy();
      return entry.title;
    });
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('only reads and pure prepares claim to be read-only', () => {
    for (const [name, entry] of entries) {
      const a = mcpAnnotations(entry);
      const expected = entry.tier === 'read' || (entry.tier === 'prepare' && entry.pure === true);
      expect(a.readOnlyHint, `${name}: readOnlyHint`).toBe(expected);
      expect(a.openWorldHint, `${name}: openWorldHint`).toBe(entry.openWorld === true);
      if (a.readOnlyHint) expect(a.destructiveHint, `${name}: read-only yet destructive`).toBe(false);
      if (entry.pure) expect(entry.tier, `${name}: pure outside prepare`).toBe('prepare');
    }
    expect(mcpAnnotations(MCP_TOOL_MANIFEST.timerActionTool).readOnlyHint).toBe(false);
    expect(mcpAnnotations(MCP_TOOL_MANIFEST.createPlanBoardTool).readOnlyHint).toBe(false);
    expect(mcpAnnotations(MCP_TOOL_MANIFEST.applyAssistantTool).destructiveHint).toBe(true);
  });

  it('every MCP description ends with its own anchor in the public reference', () => {
    for (const [name, entry] of entries) {
      const d = mcpDescription(name, entry);
      expect(d.endsWith(` Docs: ${MCP_DOCS_URL}#${name}`), `${name}: docs link`).toBe(true);
      expect(d.length, `${name}: empty description`).toBeGreaterThan(` Docs: ${MCP_DOCS_URL}#${name}`.length + 20);
    }
    // The in-app bot's wording ("navigate") must not reach an outside agent.
    expect(mcpDescription('navigateToPageTool', MCP_TOOL_MANIFEST.navigateToPageTool)).toContain('does not open anything');
  });

  it('only the tool that fetches an address the caller names reaches the open web', () => {
    const open = entries.filter(([, e]) => mcpAnnotations(e).openWorldHint).map(([n]) => n);
    expect(open).toEqual(['uploadMediaFromUrlTool']);
  });

  it('a shop or prospect write is not filed as "only your own records"', () => {
    // These apply at once to records other members (and buyers) see.
    for (const name of [
      'createRikmaProductTool',
      'setShopStockTool',
      'updateRikmaOrderStatusTool',
      'setProductImagesTool',
      'upsertProductVariantsTool',
      'addRikmaProspectsTool',
      'submitProspectMessageTool',
      'logLeadActivityTool'
    ]) {
      expect(MCP_TOOL_MANIFEST[name].tier, name).toBe('rikmaWrite');
    }
    // An edit to a rikma product's terms is a proposal the partners answer.
    expect(MCP_TOOL_MANIFEST.proposeProductEditTool.tier).toBe('consentWrite');
    expect(MCP_TOOL_MANIFEST.proposeProductEditsBatchTool.tier).toBe('consentWrite');
  });

  it('the tools that call a model are in the ai bucket', () => {
    expect(MCP_TOOL_MANIFEST.scanProjectDirectionsTool.ai).toBe(true);
    expect(MCP_TOOL_MANIFEST.planProjectWorkTool.ai).toBe(true);
  });
});

describe('integration keys (keyScope)', () => {
  const entries = Object.entries(MCP_TOOL_MANIFEST);

  it('a keyScope is either a rikma read guarded by membership, or a personal opportunities tool', () => {
    for (const [name, entry] of entries) {
      if (!entry.keyScope) continue;
      if (entry.personal) {
        // The member's own agent, working for the member alone (PLAN_DISCOVERY_NETWORK §6.2).
        expect(PERSONAL_CAPABILITIES as readonly string[], name).toContain(entry.keyScope);
        expect(['read', 'selfWrite'], `${name}: a personal key never writes past the member`).toContain(entry.tier);
        continue;
      }
      expect(entry.tier, `${name}: keyScope on a non-read tool`).toBe('read');
      expect(entry.project, `${name}: keyScope needs project:'member'`).toBe('member');
      expect(entry.keyScope, name).toMatch(/^[a-z]+:read$/);
    }
  });

  it('an opportunities key reaches its four tools and nothing else of the account', () => {
    const access = mcpKeyAccess({ project: null, scopes: ['opportunities:read', 'opportunities:write'] });
    expect(access.projects).toBeUndefined();
    const open = entries
      .filter(([, e]) => integrationAllows(e, access) && personalAllows(e, access))
      .map(([n]) => n)
      .sort();
    expect(open).toEqual(['getDiscoveryPrefsTool', 'listMyOpportunitiesTool', 'listPeopleForMeTool', 'submitOpportunityTool']);
  });

  it('a read-only opportunities key cannot submit', () => {
    const access = mcpKeyAccess({ project: null, scopes: ['opportunities:read'] });
    expect(integrationAllows(MCP_TOOL_MANIFEST.submitOpportunityTool, access)).toBe(false);
  });

  it('opportunities scopes mixed with a rikma capability stay a rikma key', () => {
    const access = mcpKeyAccess({ project: null, scopes: ['opportunities:write', 'orders:read'] });
    expect(access.projects).toEqual(['__no_rikma__']);
    expect(personalAllows(MCP_TOOL_MANIFEST.submitOpportunityTool, access)).toBe(false);
  });

  it('no user-wide tool is open to an integration key', () => {
    for (const name of ['getMyUpdatesTool', 'listMyMatchesTool', 'findUserProjectsTool', 'getMyStakeTool',
      'listMyConversationsTool', 'listMyWishesTool', 'listUserMissionsTool', 'listMyTasksTool']) {
      expect(MCP_TOOL_MANIFEST[name]?.keyScope, name).toBeUndefined();
    }
  });

  it('an orders key reaches the order tools, an MCP key only through its own rules', () => {
    const grants = ['orders:read'];
    const open = entries.filter(([, e]) => integrationAllows(e, { integrationGrants: grants })).map(([n]) => n).sort();
    expect(open).toEqual(['getRikmaOrderTool', 'listRikmaOrdersTool']);
    expect(entries.every(([, e]) => integrationAllows(e, {}))).toBe(true);
  });
});

describe('personal tools and rikma-limited keys', () => {
  const entries = Object.entries(MCP_TOOL_MANIFEST);

  // Tools with no rikma guard that are NOT the user's private records: shared
  // lookups anyone could do, or tools that narrow to the key's rikmas inside
  // (named next to each). A new tool with no rikma guard must land here or be
  // marked personal — the choice cannot be skipped.
  const OPEN_TO_RIKMA_KEYS: Record<string, string> = {
    findUserProjectsTool: 'narrows to the key scope',
    findMissionTool: 'scopedOutput',
    getActiveTimersTool: 'scopedOutput',
    searchCatalogTool: 'public openings',
    searchRikmasTool: 'public directory',
    prepareWishTool: 'text in, link out: reads and saves nothing',
    getWishPlanTool: 'whoever holds the link; a limited key never reads it as the owner',
    answerWishPlanTool: 'text in, link out: reads and saves nothing',
    findPartnersTool: 'opted-in people, no contact details',
    searchContentTool: 'narrows to the key scope inside',
    listMyApplicationsTool: 'narrows to the key scope inside',
    previewWishTool: 'reads nothing, breaks down the given text',
    readConversationTool: 'forumAllowedByKey',
    postConversationMessageTool: 'forumAllowedByKey',
    getTaskContextTool: 'taskAllowedByKey',
    reportTaskTool: 'taskAllowedByKey',
    getSitePagesTool: 'site map',
    navigateToPageTool: 'computes a link',
    createProjectTool: 'computes a prefilled link',
    applyToMissionTool: 'applyRefusal checks the key scope',
    withdrawCandidacyTool: 'withdrawRefusal checks the key scope',
    getUploadSessionTool: 'checks the key reaches the rikma its token names'
  };

  it('every tool without a rikma guard is either personal or deliberately open', () => {
    for (const [name, entry] of entries) {
      if (entry.project || entry.mission || entry.scopedOutput || entry.audience) continue;
      if (entry.personal) continue;
      expect(OPEN_TO_RIKMA_KEYS[name], `${name}: mark it personal, or add it to OPEN_TO_RIKMA_KEYS with why`).toBeDefined();
    }
  });

  it('own wishes, matches and drafts are personal', () => {
    for (const name of ['listMyMatchesTool', 'listMyWishesTool', 'getWishDetailsTool', 'listMyWishOffersTool',
      'getAssistantTool', 'applyAssistantTool']) {
      expect(MCP_TOOL_MANIFEST[name]?.personal, name).toBe(true);
    }
  });

  it('a personal tool is hidden from a rikma-limited key only', () => {
    const wishes = MCP_TOOL_MANIFEST.listMyWishesTool;
    expect(personalAllows(wishes, { projects: ['89'] })).toBe(false);
    expect(personalAllows(wishes, {})).toBe(true);
    expect(personalAllows(MCP_TOOL_MANIFEST.searchCatalogTool, { projects: ['89'] })).toBe(true);
  });
});

describe('mcpKeyAccess', () => {
  it('reads a flat capability list as an integration key bound to its rikma relation', () => {
    expect(mcpKeyAccess({ project: { id: '89' }, scopes: ['orders:read'] })).toEqual({
      projects: ['89'], ops: [], integrationGrants: ['orders:read']
    });
    // The legacy sales key.
    expect(mcpKeyAccess({ project: { id: '89' }, scopes: ['sales:report'] }).integrationGrants).toEqual(['sales:report']);
  });

  it('an integration key without a rikma is limited to none, never unrestricted', () => {
    const a = mcpKeyAccess({ project: null, scopes: ['orders:read'] });
    expect(a.projects?.length).toBe(1);
    expect(a.projects).not.toContain('orders:read');
  });

  it('an MCP rikma key reaches its rikma, a personal key everything', () => {
    expect(mcpKeyAccess({ project: { id: '89' }, scopes: { projects: ['89'] } })).toEqual({ projects: ['89'], ops: [] });
    expect(mcpKeyAccess({ project: null, scopes: null })).toEqual({ ops: [] });
    expect(mcpKeyAccess({ project: null, scopes: { ops: ['mcp:write'] } })).toEqual({ ops: ['mcp:write'] });
    // Legacy plain array of rikma ids on a personal key.
    expect(mcpKeyAccess({ project: null, scopes: ['89', '90'] })).toEqual({ projects: ['89', '90'], ops: [] });
  });

  it('the rikma relation wins over the JSON', () => {
    expect(mcpKeyAccess({ project: { id: '89' }, scopes: { projects: ['90'] } }).projects).toEqual(['89']);
  });
});

describe('tierAllowed', () => {
  it('sharedWrite needs mcp:write', () => {
    expect(tierAllowed('sharedWrite', [])).toBe(false);
    expect(tierAllowed('sharedWrite', [MCP_WRITE_SCOPE])).toBe(true);
  });

  it('communicate is on by default, off for a key that lists ops without mcp:post (D1)', () => {
    expect(tierAllowed('communicate', [])).toBe(true);
    expect(tierAllowed('communicate', ['mcp:write'])).toBe(false);
    expect(tierAllowed('communicate', ['mcp:post'])).toBe(true);
  });

  it('everything else is always on', () => {
    for (const tier of ['read', 'prepare', 'selfWrite', 'rikmaWrite', 'consentWrite'] as const) {
      expect(tierAllowed(tier, [])).toBe(true);
    }
  });

  it('mcp:read lists read-only tools and nothing else, whatever else the key lists', () => {
    expect(tierAllowed('read', [MCP_READ_SCOPE])).toBe(true);
    expect(tierAllowed('prepare', [MCP_READ_SCOPE], true)).toBe(true);
    expect(tierAllowed('prepare', [MCP_READ_SCOPE])).toBe(false);
    for (const tier of ['selfWrite', 'rikmaWrite', 'consentWrite', 'communicate'] as const) {
      expect(tierAllowed(tier, [MCP_READ_SCOPE]), tier).toBe(false);
    }
    expect(tierAllowed('sharedWrite', [MCP_READ_SCOPE, MCP_WRITE_SCOPE])).toBe(false);
    expect(tierAllowed('communicate', [MCP_READ_SCOPE, 'mcp:post'])).toBe(false);
  });

  it('mcp:read agrees with the readOnlyHint of every tool', () => {
    for (const [name, entry] of Object.entries(MCP_TOOL_MANIFEST)) {
      expect(tierAllowed(entry.tier, [MCP_READ_SCOPE], entry.pure), name).toBe(mcpAnnotations(entry).readOnlyHint);
    }
  });
});

describe('server instructions', () => {
  it('name only tools the manifest exposes (an agent would go looking for the rest)', async () => {
    const { MCP_INSTRUCTIONS } = await import('./instructions');
    const named = new Set(MCP_INSTRUCTIONS.match(/\b[a-z][A-Za-z]+Tool\b/g) ?? []);
    for (const name of named) {
      expect(MCP_TOOL_MANIFEST, `instructions name ${name}`).toHaveProperty(name);
    }
  });
});
