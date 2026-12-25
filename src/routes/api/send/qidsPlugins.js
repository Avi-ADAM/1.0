// A rikma's own set of tools (docs/inprogress/PLAN_PLUGINS.md). Every qid here
// touches what 1.0b adds (the plugin-install collection, Decision.pluginChange),
// so it is kept apart from the shared queries: a backend without it refuses
// these alone, and every reader takes a refusal as "nothing was put away".
// Server-only (serviceAdmin in qidsAccess.js) — $lib/server/plugins/installs
// runs them, after the caller's own membership check.

const INSTALL = `id attributes { pluginKey state manifest }`;
const CATALOG = `id attributes { key name description page icon door source state registeredBy { data { id } } }`;

export const pluginQids = {
  pluginInstallsOfProject: `query PluginInstallsOfProject($pid: ID!) {
    pluginInstalls(filters: { project: { id: { eq: $pid } } }, pagination: { limit: 200 }) { data { ${INSTALL} } }
  }`,

  // What was put away or added in any of one member's rikmas — the MCP tool list
  // hides a tool only when it is off in all of them.
  pluginChoicesOfUser: `query PluginChoicesOfUser($uid: ID!) {
    usersPermissionsUser(id: $uid) { data { id attributes {
      projects_1s(pagination: { limit: -1 }) { data { id } }
    } } }
    pluginInstalls(filters: { project: { user_1s: { id: { eq: $uid } } } }, pagination: { limit: -1 }) {
      data { id attributes { pluginKey state project { data { id } } } }
    }
  }`,

  // The store page: the member's rikmas, what each one chose, and what is on the
  // table there, so "add to a rikma" says where it already is.
  pluginStoreOfUser: `query PluginStoreOfUser($uid: ID!) {
    usersPermissionsUser(id: $uid) { data { id attributes {
      projects_1s(pagination: { limit: -1 }) { data { id attributes {
        projectName
        profilePic { data { attributes { url formats } } }
        user_1s(pagination: { limit: -1 }) { data { id } }
      } } }
    } } }
    pluginInstalls(filters: { project: { user_1s: { id: { eq: $uid } } } }, pagination: { limit: -1 }) {
      data { id attributes { pluginKey state project { data { id } } } }
    }
    decisions(
      filters: { kind: { eq: "plugin" }, archived: { ne: true }, projects: { user_1s: { id: { eq: $uid } } } }
      pagination: { limit: 100 }
    ) { data { id attributes { pluginChange projects { data { id } } } } }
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
  }`,

  // A rikma's own tool keeps its records here (plugin-record, 1.0b). Run only by
  // $lib/server/plugins/records, after the frame token and the member were checked.
  pluginRecordsList: `query PluginRecordsList($pid: ID!, $key: String!, $kind: String!, $start: Int!, $limit: Int!) {
    pluginRecords(
      filters: { project: { id: { eq: $pid } }, pluginKey: { eq: $key }, kind: { eq: $kind } }
      sort: ["id:asc"]
      pagination: { start: $start, limit: $limit }
    ) { data { id attributes { recordId data updatedAt } } meta { pagination { total } } }
  }`,

  pluginRecordFind: `query PluginRecordFind($pid: ID!, $key: String!, $kind: String!, $rid: String!) {
    pluginRecords(
      filters: { project: { id: { eq: $pid } }, pluginKey: { eq: $key }, kind: { eq: $kind }, recordId: { eq: $rid } }
      pagination: { limit: 2 }
    ) { data { id } }
  }`,

  // Which of these records exist already — one read for a whole batch.
  pluginRecordsByIds: `query PluginRecordsByIds($pid: ID!, $key: String!, $kind: String!, $rids: [String]!, $limit: Int!) {
    pluginRecords(
      filters: { project: { id: { eq: $pid } }, pluginKey: { eq: $key }, kind: { eq: $kind }, recordId: { in: $rids } }
      pagination: { limit: $limit }
    ) { data { id attributes { recordId } } }
  }`,

  pluginRecordCount: `query PluginRecordCount($pid: ID!, $key: String!) {
    pluginRecords(filters: { project: { id: { eq: $pid } }, pluginKey: { eq: $key } }, pagination: { limit: 1 }) {
      meta { pagination { total } }
    }
  }`,

  pluginRecordCreate: `mutation PluginRecordCreate($data: PluginRecordInput!) {
    createPluginRecord(data: $data) { data { id attributes { updatedAt } } }
  }`,

  pluginRecordUpdate: `mutation PluginRecordUpdate($id: ID!, $data: PluginRecordInput!) {
    updatePluginRecord(id: $id, data: $data) { data { id attributes { updatedAt } } }
  }`,

  pluginRecordDelete: `mutation PluginRecordDelete($id: ID!) {
    deletePluginRecord(id: $id) { data { id } }
  }`,

  // The shared plugin catalog (the plugin collection, 1.0b). Run only by
  // $lib/server/plugins/catalog and the registration action.
  pluginCatalogList: `query PluginCatalogList {
    plugins(sort: ["name:asc"], pagination: { limit: 500 }) { data { ${CATALOG} } }
  }`,

  pluginCatalogFind: `query PluginCatalogFind($key: String!) {
    plugins(filters: { key: { eq: $key } }, sort: ["id:asc"], pagination: { limit: 1 }) {
      data { ${CATALOG} }
    }
  }`,

  // A developer's own registrations: what waits for the catalog rikma, and what is listed.
  pluginCatalogOfUser: `query PluginCatalogOfUser($uid: ID!) {
    plugins(filters: { registeredBy: { id: { eq: $uid } } }, sort: ["id:desc"], pagination: { limit: 50 }) {
      data { ${CATALOG} }
    }
  }`,

  pluginCatalogCreate: `mutation PluginCatalogCreate($data: PluginInput!) {
    createPlugin(data: $data) { data { id } }
  }`,

  pluginCatalogUpdate: `mutation PluginCatalogUpdate($id: ID!, $data: PluginInput!) {
    updatePlugin(id: $id, data: $data) { data { id } }
  }`
};
