// What a tool or a connected site asks the rikma: Decision kind `question`
// (docs/HOWTO_CONNECT_SITE.md). Every qid here touches what 1.0b adds
// (Decision.question, Decision.questionRef), so it is kept apart from the shared
// queries: a backend without the fields refuses these alone. Server-only
// (serviceAdmin in qidsAccess.js) — $lib/server/decision/question runs them,
// after the caller's own membership check.

const ROW = `id attributes {
  kind archived createdAt question questionRef
  projects { data { id } }
  vots { what ide order zman users_permissions_user { data { id } } }
  timegrama { data { id attributes { date done } } }
}`;

export const questionQids = {
  questionRead: `query QuestionRead($id: ID!) {
    decision(id: $id) { data { ${ROW} } }
  }`,

  // The newest first: a question may be asked again after it was decided.
  questionFind: `query QuestionFind($pid: ID!, $ref: String!) {
    decisions(
      filters: { kind: { eq: "question" }, questionRef: { eq: $ref }, projects: { id: { eq: $pid } } }
      sort: ["id:desc"]
      pagination: { limit: 1 }
    ) { data { ${ROW} } }
  }`,

  questionsOfAsker: `query QuestionsOfAsker($pid: ID!, $prefix: String!, $start: Int!, $limit: Int!) {
    decisions(
      filters: { kind: { eq: "question" }, questionRef: { startsWith: $prefix }, projects: { id: { eq: $pid } } }
      sort: ["id:desc"]
      pagination: { start: $start, limit: $limit }
    ) { data { ${ROW} } meta { pagination { total } } }
  }`,

  questionCreate: `mutation QuestionCreate(
    $projectIds: [ID]
    $publishedAt: DateTime
    $name: String
    $question: JSON
    $ref: String
    $archived: Boolean
    $vots: [ComponentProjectsVotsInput]
  ) {
    createDecision(data: {
      projects: $projectIds
      publishedAt: $publishedAt
      kind: question
      decisionName: $name
      archived: $archived
      question: $question
      questionRef: $ref
      vots: $vots
    }) { data { id } }
  }`,

  questionCounter: `mutation QuestionCounter(
    $id: ID!
    $question: JSON
    $vots: [ComponentProjectsVotsInput]
    $negodes: [ComponentProjectsNegodesInput]
  ) {
    updateDecision(id: $id, data: { question: $question, vots: $vots, negodes: $negodes }) { data { id } }
  }`,

  questionSettle: `mutation QuestionSettle($id: ID!, $question: JSON) {
    updateDecision(id: $id, data: { question: $question }) { data { id } }
  }`
};
