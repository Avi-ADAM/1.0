// Reports about content (docs/inprogress/PLAN_REPORTS.md §5, §6.2). Spread into `qids` in
// qids.js; dependency-free for the same reason qids.js is.
//
// Every one is serviceAdmin-only in qidsAccess.js: a row says who reported whom. They are
// asked by $lib/server/report/content and $lib/server/report/items alone.

const ROW = `id attributes {
  itemType itemId caseId reason words inImage page lang copy authors reporterId wantsReply
  status outcome held heldUntil answerUntil log createdAt
}`;
const OWNERS = `user_1s(pagination: { limit: 100 }) { data { id } }`;
const ASKED_BY = `users_permissions_users { data { id } }`;

export const contentReportQids = {
  'contentReportCreate': `mutation ContentReportCreate($data: ContentReportInput!) {
    createContentReport(data: $data) { data { id } }
  }`,
  'contentReportUpdate': `mutation ContentReportUpdate($id: ID!, $data: ContentReportInput!) {
    updateContentReport(id: $id, data: $data) { data { id } }
  }`,
  'contentReportById': `query ContentReportById($id: ID!) {
    contentReport(id: $id) { data { ${ROW} } }
  }`,
  // The case of an item that is still being handled; later reports of it join this one.
  'contentReportOpenCase': `query ContentReportOpenCase($itemType: String!, $itemId: String!) {
    contentReports(
      filters: { itemType: { eq: $itemType }, itemId: { eq: $itemId }, caseId: { null: true }, status: { ne: "closed" } }
      sort: "id:asc"
      pagination: { limit: 1 }
    ) { data { ${ROW} } }
  }`,
  // Every case there was of an item: what was already looked at is not looked at again.
  'contentReportItemCases': `query ContentReportItemCases($itemType: String!, $itemId: String!) {
    contentReports(
      filters: { itemType: { eq: $itemType }, itemId: { eq: $itemId }, caseId: { null: true } }
      sort: "id:desc"
      pagination: { limit: 20 }
    ) { data { ${ROW} } }
  }`,
  'contentReportCases': `query ContentReportCases($limit: Int!) {
    contentReports(filters: { caseId: { null: true } }, sort: "createdAt:desc", pagination: { limit: $limit }) { data { ${ROW} } }
  }`,
  'contentReportJoined': `query ContentReportJoined($caseId: String!) {
    contentReports(filters: { caseId: { eq: $caseId } }, sort: "id:asc", pagination: { limit: 100 }) { data { ${ROW} } }
  }`,
  'contentReportsHeld': `query ContentReportsHeld($start: Int!) {
    contentReports(filters: { held: { eq: true } }, sort: "id:asc", pagination: { start: $start, limit: 100 }) {
      data { id attributes { itemType itemId authors status heldUntil } }
    }
  }`,
  // Hidden with no date and not settled: what the AI hid, until a person decides.
  'contentReportsWaiting': `query ContentReportsWaiting {
    contentReports(
      filters: { held: { eq: true }, heldUntil: { null: true }, status: { ne: "closed" } }
      sort: "id:asc"
      pagination: { limit: 100 }
    ) { data { ${ROW} } }
  }`,
  // What a clock has run out for.
  'contentReportsDue': `query ContentReportsDue($now: DateTime!) {
    contentReports(
      filters: { status: { ne: "closed" }, or: [{ answerUntil: { lt: $now } }, { held: { eq: true }, heldUntil: { lt: $now } }] }
      sort: "id:asc"
      pagination: { limit: 100 }
    ) { data { ${ROW} } }
  }`,

  // ── The reported thing itself, one light read per kind ────────────────────
  'reportItemProject': `query ReportItemProject($id: ID!) {
    project(id: $id) { data { id attributes { projectName publicDescription linkToWebsite fblink twiterlink discordlink githublink profilePic { data { attributes { url } } } ${OWNERS} } } }
  }`,
  'reportItemOpenMission': `query ReportItemOpenMission($id: ID!) {
    openMission(id: $id) { data { id attributes {
      name descrip hearotMeyuchadot publicklinks archived lifecycle source project { data { id attributes { ${OWNERS} } } } ratson { data { id attributes { ${ASKED_BY} } } }
    } } }
  }`,
  'reportItemOpenMashaabim': `query ReportItemOpenMashaabim($id: ID!) {
    openMashaabim(id: $id) { data { id attributes {
      name descrip spnot linkto archived lifecycle source project { data { id attributes { ${OWNERS} } } } ratson { data { id attributes { ${ASKED_BY} } } }
    } } }
  }`,
  'reportItemMatanot': `query ReportItemMatanot($id: ID!) {
    matanot(id: $id) { data { id attributes {
      name desc archived lifecycle hideFromDiscovery pic { data { attributes { url } } } owner_user { data { id } } projectcreates { data { id attributes { ${OWNERS} } } }
    } } }
  }`,
  'reportItemUser': `query ReportItemUser($id: ID!) {
    usersPermissionsUser(id: $id) { data { id attributes { username bio profilePic { data { attributes { url } } } } } }
  }`,
  'reportItemRatson': `query ReportItemRatson($id: ID!) {
    ratson(id: $id) { data { id attributes { name desc longDes link access_mode status_ratson ${ASKED_BY} } } }
  }`,
  'reportItemMaagad': `query ReportItemMaagad($id: ID!) {
    maagad(id: $id) { data { id attributes { name canonical_desc } } }
  }`,
  // Published with no page to report it from; read when it is published (PLAN_PUBLISH_SCAN).
  'reportItemMission': `query ReportItemMission($id: ID!) { mission(id: $id) { data { id attributes { missionName descrip } } } }`,
  'reportItemMashaabim': `query ReportItemMashaabim($id: ID!) { mashaabim(id: $id) { data { id attributes { name descrip linkto } } } }`,
  'reportItemSkill': `query ReportItemSkill($id: ID!) { skill(id: $id) { data { id attributes { skillName descrip } } } }`,
  'reportItemTafkidim': `query ReportItemTafkidim($id: ID!) { tafkidim(id: $id) { data { id attributes { roleDescription descrip } } } }`,
  'reportItemWorkWay': `query ReportItemWorkWay($id: ID!) { workWay(id: $id) { data { id attributes { workWayName } } } }`,
  'reportItemVallue': `query ReportItemVallue($id: ID!) { vallue(id: $id) { data { id attributes { valueName descrip } } } }`,
  'reportItemSp': `query ReportItemSp($id: ID!) {
    sp(id: $id) { data { id attributes { name descrip linkto archived users_permissions_user { data { id } } } } }
  }`,
  'reportItemMissionOffer': `query ReportItemMissionOffer($id: ID!) {
    missionOffer(id: $id) { data { id attributes { name descrip archived active users_permissions_user { data { id } } } } }
  }`,
  'reportItemRikmaEvent': `query ReportItemRikmaEvent($id: ID!) {
    rikmaEvent(id: $id) { data { id attributes {
      title tagline description outcomes audience status lifecycle agenda { title desc } faq { q a }
      cover { data { attributes { url } } } project { data { id attributes { ${OWNERS} } } }
    } } }
  }`,

  // The next ones by number, for the one pass over what was published before the check existed.
  'scanIdsProject': `query ScanIdsProject($after: ID!, $limit: Int!) {
    projects(filters: { id: { gt: $after } }, sort: "id:asc", pagination: { limit: $limit }) { data { id } }
  }`,
  'scanIdsRatson': `query ScanIdsRatson($after: ID!, $limit: Int!) {
    ratsons(filters: { id: { gt: $after } }, sort: "id:asc", pagination: { limit: $limit }) { data { id } }
  }`,
  'scanIdsMatanot': `query ScanIdsMatanot($after: ID!, $limit: Int!) {
    matanots(filters: { id: { gt: $after } }, sort: "id:asc", pagination: { limit: $limit }) { data { id } }
  }`,
  'scanIdsOpenMission': `query ScanIdsOpenMission($after: ID!, $limit: Int!) {
    openMissions(filters: { id: { gt: $after } }, sort: "id:asc", pagination: { limit: $limit }) { data { id } }
  }`,
  'scanIdsOpenMashaabim': `query ScanIdsOpenMashaabim($after: ID!, $limit: Int!) {
    openMashaabims(filters: { id: { gt: $after } }, sort: "id:asc", pagination: { limit: $limit }) { data { id } }
  }`,
  'scanIdsMaagad': `query ScanIdsMaagad($after: ID!, $limit: Int!) {
    maagads(filters: { id: { gt: $after } }, sort: "id:asc", pagination: { limit: $limit }) { data { id } }
  }`,
  'scanIdsRikmaEvent': `query ScanIdsRikmaEvent($after: ID!, $limit: Int!) {
    rikmaEvents(filters: { id: { gt: $after } }, sort: "id:asc", pagination: { limit: $limit }) { data { id } }
  }`,
  'scanIdsUser': `query ScanIdsUser($after: ID!, $limit: Int!) {
    usersPermissionsUsers(filters: { id: { gt: $after } }, sort: "id:asc", pagination: { limit: $limit }) { data { id } }
  }`,
  'scanIdsMission': `query ScanIdsMission($after: ID!, $limit: Int!) {
    missions(filters: { id: { gt: $after } }, sort: "id:asc", pagination: { limit: $limit }) { data { id } }
  }`,
  'scanIdsMashaabim': `query ScanIdsMashaabim($after: ID!, $limit: Int!) {
    mashaabims(filters: { id: { gt: $after } }, sort: "id:asc", pagination: { limit: $limit }) { data { id } }
  }`,
  'scanIdsSp': `query ScanIdsSp($after: ID!, $limit: Int!) {
    sps(filters: { id: { gt: $after } }, sort: "id:asc", pagination: { limit: $limit }) { data { id } }
  }`,
  'scanIdsMissionOffer': `query ScanIdsMissionOffer($after: ID!, $limit: Int!) {
    missionOffers(filters: { id: { gt: $after } }, sort: "id:asc", pagination: { limit: $limit }) { data { id } }
  }`,
  'scanIdsSkill': `query ScanIdsSkill($after: ID!, $limit: Int!) {
    skills(filters: { id: { gt: $after } }, sort: "id:asc", pagination: { limit: $limit }) { data { id } }
  }`,
  'scanIdsTafkidim': `query ScanIdsTafkidim($after: ID!, $limit: Int!) {
    tafkidims(filters: { id: { gt: $after } }, sort: "id:asc", pagination: { limit: $limit }) { data { id } }
  }`,
  'scanIdsVallue': `query ScanIdsVallue($after: ID!, $limit: Int!) {
    vallues(filters: { id: { gt: $after } }, sort: "id:asc", pagination: { limit: $limit }) { data { id } }
  }`,
  'scanIdsWorkWay': `query ScanIdsWorkWay($after: ID!, $limit: Int!) {
    workWays(filters: { id: { gt: $after } }, sort: "id:asc", pagination: { limit: $limit }) { data { id } }
  }`,

  // A row of the shared catalog is hidden by unpublishing it ($at: null), and comes back with a date.
  'contentShowMission': `mutation ContentShowMission($id: ID!, $at: DateTime) { updateMission(id: $id, data: { publishedAt: $at }) { data { id } } }`,
  'contentShowMashaabim': `mutation ContentShowMashaabim($id: ID!, $at: DateTime) { updateMashaabim(id: $id, data: { publishedAt: $at }) { data { id } } }`,
  'contentShowSkill': `mutation ContentShowSkill($id: ID!, $at: DateTime) { updateSkill(id: $id, data: { publishedAt: $at }) { data { id } } }`,
  'contentShowTafkidim': `mutation ContentShowTafkidim($id: ID!, $at: DateTime) { updateTafkidim(id: $id, data: { publishedAt: $at }) { data { id } } }`,
  'contentShowWorkWay': `mutation ContentShowWorkWay($id: ID!, $at: DateTime) { updateWorkWay(id: $id, data: { publishedAt: $at }) { data { id } } }`,
  'contentShowVallue': `mutation ContentShowVallue($id: ID!, $at: DateTime) { updateVallue(id: $id, data: { publishedAt: $at }) { data { id } } }`,

  // Who a note about their content goes to. The address is used and never shown.
  'reportMailbox': `query ReportMailbox($ids: [ID]!) {
    usersPermissionsUsers(filters: { id: { in: $ids } }, pagination: { limit: 100 }) {
      data { id attributes { username email lang blocked machshirs { data { id attributes { jsoni } } } } }
    }
  }`
};
