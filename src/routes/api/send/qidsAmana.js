// The shared base of the Amana (docs/inprogress/PLAN_AMANA_BASE.md). Spread into
// `qids` in qids.js; dependency-free for the same reason qids.js is.
//
// Every one is serviceAdmin-only in qidsAccess.js and is asked by
// $lib/server/amana/store alone: a signature carries a name, and an answer says
// what someone thinks. No read here gives back `stop`, `voter` or `signedBy`.

const TEXT = `id attributes { parts text version { data { id attributes { key number intentions(pagination: { limit: 20 }) { data { id attributes { key } } } } } } }`;
const TOTAL = `meta { pagination { total } }`;

export const amanaQids = {
  'amanaCurrentText': `query AmanaCurrentText($lang: String!) {
    amanaTexts(
      filters: { lang: { eq: $lang }, state: { eq: "current" }, version: { state: { eq: "current" }, clause: { eq: 1 } } }
      sort: "id:desc"
      pagination: { limit: 1 }
    ) { data { ${TEXT} } }
  }`,
  'amanaIntentions': `query AmanaIntentions($keys: [String]) {
    amanaIntentions(filters: { key: { in: $keys } }, pagination: { limit: 20 }) { data { id attributes { key } } }
  }`,
  'amanaIntentionCreate': `mutation AmanaIntentionCreate($data: AmanaIntentionInput!) {
    createAmanaIntention(data: $data) { data { id } }
  }`,
  'amanaVersionByKey': `query AmanaVersionByKey($key: String!) {
    amanaVersions(filters: { key: { eq: $key } }, sort: "id:asc", pagination: { limit: 1 }) { data { id } }
  }`,
  'amanaVersionCreate': `mutation AmanaVersionCreate($data: AmanaVersionInput!) {
    createAmanaVersion(data: $data) { data { id } }
  }`,
  'amanaTextCreate': `mutation AmanaTextCreate($data: AmanaTextInput!) {
    createAmanaText(data: $data) { data { id } }
  }`,

  // ── signatures ──
  'amanaSignatureByKey': `query AmanaSignatureByKey($key: String!) {
    amanaSignatures(filters: { key: { eq: $key } }, sort: "id:asc", pagination: { limit: 1 }) { data { id attributes { name signedAt endedAt text { data { id } } } } }
  }`,
  'amanaSignatureCreate': `mutation AmanaSignatureCreate($data: AmanaSignatureInput!) {
    createAmanaSignature(data: $data) { data { id } }
  }`,
  'amanaSignatureUpdate': `mutation AmanaSignatureUpdate($id: ID!, $data: AmanaSignatureInput!) {
    updateAmanaSignature(id: $id, data: $data) { data { id } }
  }`,

  // ── answers ──
  'amanaAnswersByKeys': `query AmanaAnswersByKeys($keys: [String]) {
    amanaAnswers(filters: { key: { in: $keys } }, pagination: { limit: 250 }) { data { id attributes { key say hear because } } }
  }`,
  'amanaAnswerCreate': `mutation AmanaAnswerCreate($data: AmanaAnswerInput!) {
    createAmanaAnswer(data: $data) { data { id } }
  }`,
  'amanaAnswerUpdate': `mutation AmanaAnswerUpdate($id: ID!, $data: AmanaAnswerInput!) {
    updateAmanaAnswer(id: $id, data: $data) { data { id } }
  }`,

  // ── counts, over every language of one version ──
  'amanaCounts': `query AmanaCounts($version: ID!) {
    signed: amanaSignatures(filters: { endedAt: { null: true }, text: { version: { id: { eq: $version } } } }, pagination: { limit: 1 }) { ${TOTAL} }
    no: amanaAnswers(filters: { say: { eq: false }, intention: { id: { null: true } }, text: { version: { id: { eq: $version } } } }, pagination: { limit: 1 }) { ${TOTAL} }
    defence: amanaAnswers(filters: { say: { eq: false }, because: { eq: "defence" }, intention: { id: { null: true } }, text: { version: { id: { eq: $version } } } }, pagination: { limit: 1 }) { ${TOTAL} }
  }`,
  'amanaPointCounts': `query AmanaPointCounts($version: ID!, $point: String!) {
    no: amanaAnswers(filters: { say: { eq: false }, intention: { key: { eq: $point } }, text: { version: { id: { eq: $version } } } }, pagination: { limit: 1 }) { ${TOTAL} }
    defence: amanaAnswers(filters: { say: { eq: false }, because: { eq: "defence" }, intention: { key: { eq: $point } }, text: { version: { id: { eq: $version } } } }, pagination: { limit: 1 }) { ${TOTAL} }
  }`,

  // ── proposals ──
  'amanaProposalsOpen': `query AmanaProposalsOpen($version: ID!, $lang: String!) {
    amanaProposals(
      filters: { state: { eq: "open" }, lang: { eq: $lang }, base: { id: { eq: $version } } }
      sort: "id:asc"
      pagination: { limit: 100 }
    ) { data { id attributes { kind part words sameMeaning origin intention { data { attributes { key } } } } } }
  }`,
  'amanaProposalCreate': `mutation AmanaProposalCreate($data: AmanaProposalInput!) {
    createAmanaProposal(data: $data) { data { id } }
  }`,
  'amanaProposalTally': `query AmanaProposalTally($id: ID!) {
    all: amanaAnswers(filters: { proposal: { id: { eq: $id } } }, pagination: { limit: 1 }) { ${TOTAL} }
    say: amanaAnswers(filters: { proposal: { id: { eq: $id } }, say: { eq: true } }, pagination: { limit: 1 }) { ${TOTAL} }
    hear: amanaAnswers(filters: { proposal: { id: { eq: $id } }, hear: { eq: true } }, pagination: { limit: 1 }) { ${TOTAL} }
  }`,

  // ── personal sentences ──
  'amanaSayingCreate': `mutation AmanaSayingCreate($data: AmanaSayingInput!) {
    createAmanaSaying(data: $data) { data { id } }
  }`,
  'amanaSayingsShown': `query AmanaSayingsShown($lang: String!) {
    amanaSayings(filters: { state: { eq: "shown" }, kind: { eq: "personal" }, lang: { eq: $lang } }, sort: "id:desc", pagination: { limit: 24 }) {
      data { id attributes { words disagrees(pagination: { limit: 20 }) { data { attributes { key } } } } }
    }
  }`
};
