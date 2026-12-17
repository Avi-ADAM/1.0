/**
 * Tool profiles: a named subset of MCP_TOOL_MANIFEST that one MCP door lists.
 *
 * The full door (/api/mcp) lists every tool the key may use. A directory that
 * reviews a connector tool by tool (Muse, and others like it) is better served
 * by a smaller, steadier set, so the core door (/api/mcp/core) lists only the
 * work a member does every day: updates, rikmas, missions and timers, tasks,
 * matches and applications, drafts, conversations and wishes. The shop, the
 * find-customers tools, the Growth Agent, the consensus site and the import
 * assistant stay on the full door until they are submitted on their own.
 *
 * A profile only narrows the listing: every tool in it still runs through the
 * same guard, key scope and tier checks as on the full door. The core door has
 * no public listing either - no getPlatformInfo, prepareSignup, howToConnect or
 * createNewApiKey - because a directory connector always signs in first.
 */

export interface McpToolProfile {
  id: 'core';
  /** The MCP door that lists this profile (resource path for OAuth metadata). */
  path: string;
  tools: ReadonlySet<string>;
}

export const CORE_TOOL_NAMES = [
  // updates, rikmas and money (read-only)
  'findUserProjectsTool',
  'getProjectDetailsTool',
  'getProjectMembersTool',
  'getProjectStatsTool',
  'listProjectResourcesTool',
  'getMyUpdatesTool',
  'getDecisionTool',
  'getMyStakeTool',
  'getRikmaLedgerTool',
  'searchContentTool',
  'getRikmaContextTool',
  'getPlaybookTool',
  'listRikmaProcessesTool',
  // missions and timers
  'listUserMissionsTool',
  'findMissionTool',
  'getMissionDetailsTool',
  'getMemberMissionsTool',
  'getActiveTimersTool',
  'getMissionStatsTool',
  'timerActionTool',
  'whereAmIWorkingTool',
  // tasks
  'listMyTasksTool',
  'getTaskContextTool',
  'claimTaskTool',
  'reportTaskTool',
  'createTaskTool',
  // matches and applications
  'listMyMatchesTool',
  'searchCatalogTool',
  'searchRikmasTool',
  'findPartnersTool',
  'applyToMissionTool',
  'listMyApplicationsTool',
  'withdrawCandidacyTool',
  // drafts and links (nothing is created until the person publishes)
  'createProjectTool',
  'prepareMissionTool',
  'prepareResourceTool',
  'navigateToPageTool',
  'getSitePagesTool',
  // conversations
  'listMyConversationsTool',
  'readConversationTool',
  'postConversationMessageTool',
  'openRikmaConversationTool',
  'openMissionConversationTool',
  // wishes (the concierge)
  'listMyWishesTool',
  'getWishDetailsTool'
] as const;

export const CORE_PROFILE: McpToolProfile = {
  id: 'core',
  path: '/api/mcp/core',
  tools: new Set<string>(CORE_TOOL_NAMES)
};
