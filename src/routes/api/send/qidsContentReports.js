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
    project(id: $id) { data { id attributes { projectName publicDescription profilePic { data { attributes { url } } } ${OWNERS} } } }
  }`,
  'reportItemOpenMission': `query ReportItemOpenMission($id: ID!) {
    openMission(id: $id) { data { id attributes {
      name descrip hearotMeyuchadot project { data { id attributes { ${OWNERS} } } } ratson { data { id attributes { ${ASKED_BY} } } }
    } } }
  }`,
  'reportItemOpenMashaabim': `query ReportItemOpenMashaabim($id: ID!) {
    openMashaabim(id: $id) { data { id attributes {
      name descrip spnot project { data { id attributes { ${OWNERS} } } } ratson { data { id attributes { ${ASKED_BY} } } }
    } } }
  }`,
  'reportItemMatanot': `query ReportItemMatanot($id: ID!) {
    matanot(id: $id) { data { id attributes {
      name desc pic { data { attributes { url } } } owner_user { data { id } } projectcreates { data { id attributes { ${OWNERS} } } }
    } } }
  }`,
  'reportItemUser': `query ReportItemUser($id: ID!) {
    usersPermissionsUser(id: $id) { data { id attributes { username bio profilePic { data { attributes { url } } } } } }
  }`,
  'reportItemRatson': `query ReportItemRatson($id: ID!) {
    ratson(id: $id) { data { id attributes { name desc longDes access_mode status_ratson ${ASKED_BY} } } }
  }`,
  'reportItemMaagad': `query ReportItemMaagad($id: ID!) {
    maagad(id: $id) { data { id attributes { name canonical_desc } } }
  }`,
  // Who a note about their content goes to. The address is used and never shown.
  'reportMailbox': `query ReportMailbox($ids: [ID]!) {
    usersPermissionsUsers(filters: { id: { in: $ids } }, pagination: { limit: 100 }) {
      data { id attributes { username email lang blocked machshirs { data { id attributes { jsoni } } } } }
    }
  }`
};
