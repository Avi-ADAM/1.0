// A rikma's own set of tools (docs/inprogress/PLAN_PLUGINS.md). Every qid here
// touches what 1.0b adds (the plugin-install collection, Decision.pluginChange),
// so it is kept apart from the shared queries: a backend without it refuses
// these alone, and every reader takes a refusal as "nothing was put away".
// Server-only (serviceAdmin in qidsAccess.js) — $lib/server/plugins/installs
// runs them, after the caller's own membership check.

const INSTALL = `id attributes { pluginKey state manifest }`;

export const pluginQids = {
  pluginInstallsOfProject: `query PluginInstallsOfProject($pid: ID!) {
    pluginInstalls(filters: { project: { id: { eq: $pid } } }, pagination: { limit: 200 }) { data { ${INSTALL} } }
  }`,

  // What was put away in any of one member's rikmas — the MCP tool list hides a
  // tool only when it is off in all of them.
  pluginRemovedForUser: `query PluginRemovedForUser($uid: ID!) {
    usersPermissionsUser(id: $uid) { data { id attributes {
      projects_1s(pagination: { limit: -1 }) { data { id } }
    } } }
    pluginInstalls(
      filters: { state: { eq: "removed" }, project: { user_1s: { id: { eq: $uid } } } }
      pagination: { limit: -1 }
    ) { data { id attributes { pluginKey project { data { id } } } } }
  }`,

  pluginInstallCreate: `mutation PluginInstallCreate($data: PluginInstallInput!) {
    createPluginInstall(data: $data) { data { id } }
  }`,

  pluginInstallUpdate: `mutation PluginInstallUpdate($id: ID!, $data: PluginInstallInput!) {
    updatePluginInstall(id: $id, data: $data) { data { id } }
  }`,

  // The rikma a proposal is put to: its pace, its members, what is on the table.
  pluginRikmaRead: `query PluginRikmaRead($pid: ID!) {
    project(id: $pid) { data { id attributes {
      restime
      user_1s(pagination: { limit: -1 }) { data { id } }
      decisions(filters: { kind: { eq: "plugin" }, archived: { ne: true } }, pagination: { limit: 20 }) {
        data { id attributes {
          pluginChange archived
          vots { what ide order users_permissions_user { data { id } } }
          timegrama { data { attributes { date done } } }
        } }
      }
    } } }
  }`,

  pluginDecisionCreate: `mutation PluginDecisionCreate(
    $projectIds: [ID]
    $publishedAt: DateTime
    $change: JSON
    $vots: [ComponentProjectsVotsInput]
  ) {
    createDecision(data: {
      projects: $projectIds
      publishedAt: $publishedAt
      kind: plugin
      archived: false
      pluginChange: $change
      vots: $vots
    }) { data { id } }
  }`,

  pluginDecisionRead: `query PluginDecisionRead($id: ID!) {
    decision(id: $id) { data { id attributes {
      kind archived pluginChange
      projects { data { id } }
    } } }
  }`,

  pluginDecisionCounter: `mutation PluginDecisionCounter(
    $id: ID!
    $change: JSON
    $vots: [ComponentProjectsVotsInput]
    $negodes: [ComponentProjectsNegodesInput]
  ) {
    updateDecision(id: $id, data: { pluginChange: $change, vots: $vots, negodes: $negodes }) { data { id } }
  }`
};
