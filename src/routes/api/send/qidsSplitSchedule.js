// When a rikma splits its profits — the rule, the waiting run, the calendar
// (docs/done/PLAN_SPLIT_SCHEDULE.md). Every qid here touches a field 1.0b
// adds (Tosplit.trigger/closesAt/planState, Project.splitRule,
// Decision.newSplitRule), so each caller treats a refusal as "not deployed yet"
// and falls back to the behaviour the rikma had before. All are server-only
// (serviceAdmin in qidsAccess.js): the actions and the TIMEGRAMA run them.

const NAMES = 'username nameLatin nameArabic nameCyrillic nameHebrew';

export const splitScheduleQids = {
  // Everything a run needs to compute the split itself — the same collections
  // the split screen reads (getProjectFinancials), with explicit pagination so
  // no sale is cut off by Strapi's default page.
  splitRunFinancials: `query SplitRunFinancials($pid: ID!) {
    project(id: $pid) { data { id attributes {
      restime splitRule
      user_1s(pagination: { limit: -1 }) { data { id attributes { ${NAMES} } } }
      sales(pagination: { limit: -1 }) { data { id attributes {
        in date pending splited holderStatus tosplits { data { id } }
        users_permissions_user { data { id } }
      } } }
      rikmashes(pagination: { limit: -1 }) { data { id attributes {
        total users_permissions_user { data { id } } owner_project { data { id } }
      } } }
      finnished_missions(pagination: { limit: -1 }) { data { id attributes {
        total users_permissions_user { data { id } }
      } } }
      stipend_payments(filters: { status: { eq: "confirmed" } }, pagination: { limit: -1 }) { data { id attributes {
        equityCredit equityDebit funder { data { id } } recipient { data { id } }
      } } }
    } } }
  }`,

  // What every split of the rikma covered, and where the count opened
  // (PLAN_COVER_THEN_SURPLUS §4, §6), with what the splits from before the rule
  // gave. On its own: in a query everyone uses, a 1.0b without `cover` and
  // `coverOpening` would refuse the whole query.
  splitCoverRead: `query SplitCoverRead($pid: ID!) {
    project(id: $pid) { data { id attributes {
      coverOpening
      tosplits(pagination: { limit: -1 }) { data { id attributes {
        planState finished closesAt cover
        hervachti { amount users_permissions_user { data { id } } }
        halukas(pagination: { limit: -1 }) { data { id attributes {
          amount userrecive { data { id } } recive_project { data { id } }
        } } }
      } } }
    } } }
  }`,

  splitOpeningWrite: `mutation SplitOpeningWrite($id: ID!, $opening: JSON) {
    updateProject(id: $id, data: { coverOpening: $opening }) { data { id } }
  }`,

  // Hours and finishes the rikma has not signed yet, as its votes page lists
  // them: what a split made now would leave to the next one.
  splitHoursWaiting: `query SplitHoursWaiting($pid: ID!) {
    finiapruvals(
      filters: { project: { id: { eq: $pid } }, archived: { eq: false } }
      pagination: { limit: -1 }
    ) { data { id attributes {
      noofhours perhour
      users_permissions_user { data { id } }
      timer { data { attributes { rate } } }
      mesimabetahalich { data { attributes { perhour } } }
    } } }
  }`,

  // The transfers a proposal links, to check them against the computed split.
  splitLegsRead: `query SplitLegsRead($ids: [ID]) {
    halukas(filters: { id: { in: $ids } }, pagination: { limit: -1 }) { data { id attributes {
      amount
      usersend { data { id } }
      userrecive { data { id } }
      recive_project { data { id } }
    } } }
  }`,

  // One tosplit's plan fields — read before maturing it, to tell a waiting run
  // from an ordinary proposal.
  splitPlanRead: `query SplitPlanRead($id: ID!) {
    tosplit(id: $id) { data { id attributes {
      finished trigger closesAt planState
      project { data { id } }
      vots { what users_permissions_user { data { id } } }
      halukas { data { id } }
      sales { data { id } }
      timegrama { data { id attributes { done } } }
    } } }
  }`,

  // Any partial update of a tosplit (fill a run, move its closing date, cancel it).
  splitPlanUpdate: `mutation SplitPlanUpdate($id: ID!, $data: TosplitInput!) {
    updateTosplit(id: $id, data: $data) { data { id attributes { finished planState closesAt } } }
  }`,

  // The rikma's waiting runs (normally at most one).
  splitWaitingOfProject: `query SplitWaitingOfProject($pid: ID!) {
    tosplits(
      filters: { project: { id: { eq: $pid } }, planState: { eq: "waiting" }, finished: { ne: true } }
      pagination: { limit: 20 }
    ) { data { id attributes { trigger closesAt timegrama { data { id } } } } }
  }`,

  splitRuleWrite: `mutation SplitRuleWrite($id: ID!, $rule: JSON) {
    updateProject(id: $id, data: { splitRule: $rule }) { data { id attributes { splitRule } } }
  }`,

  splitRuleDecisionCreate: `mutation SplitRuleDecisionCreate(
    $projectIds: [ID]
    $publishedAt: DateTime
    $decisionName: String
    $rule: JSON
    $vots: [ComponentProjectsVotsInput]
  ) {
    createDecision(data: {
      projects: $projectIds
      publishedAt: $publishedAt
      decisionName: $decisionName
      kind: splitRule
      newSplitRule: $rule
      vots: $vots
    }) { data { id } }
  }`,

  splitRuleDecisionRead: `query SplitRuleDecisionRead($id: ID!) {
    decision(id: $id) { data { id attributes {
      kind archived newSplitRule
      vots { what ide order zman users_permissions_user { data { id } } }
      timegrama { data { id } }
      projects { data { id attributes { restime splitRule user_1s(pagination: { limit: -1 }) { data { id } } } } }
    } } }
  }`,

  splitRuleDecisionCounter: `mutation SplitRuleDecisionCounter($id: ID!, $rule: JSON, $vots: [ComponentProjectsVotsInput]) {
    updateDecision(id: $id, data: { newSplitRule: $rule, vots: $vots }) { data { id } }
  }`,

  // The split screen's calendar: the rule, an open proposal to change it, and
  // every split the rikma has had or is waiting on.
  splitCalendarRead: `query SplitCalendarRead($pid: ID!) {
    project(id: $pid) { data { id attributes {
      restime splitRule
      decisions(filters: { kind: { eq: "splitRule" }, archived: { eq: false } }, pagination: { limit: 5 }) {
        data { id attributes {
          newSplitRule createdAt
          vots { what ide order users_permissions_user { data { id } } }
          timegrama { data { attributes { date done } } }
        } }
      }
      tosplits(pagination: { limit: 200 }, sort: ["createdAt:desc"]) { data { id attributes {
        createdAt updatedAt finished trigger closesAt planState
        hervachti { amount }
        halukas { data { id attributes { amount confirmed usersend { data { id } } userrecive { data { id } } recive_project { data { id } } } } }
        timegrama { data { attributes { date done } } }
      } } }
    } } }
  }`
};
