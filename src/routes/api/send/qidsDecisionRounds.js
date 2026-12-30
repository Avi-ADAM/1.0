// Rounds on a rikma-settings Decision (docs/inprogress/PLAN_NEGOTIATION_EVERYWHERE.md N2):
// a counter-proposal rewrites the version on the table (the Decision's `new*`
// fields) and keeps the one it replaced in `negodes`. Every field here already
// exists in 1.0b. Server-only (serviceAdmin in qidsAccess.js): counterDecision
// checks membership first, then reads and writes as the service.

export const decisionRoundQids = {
  decisionRoundRead: `query DecisionRoundRead($id: ID!) {
    decision(id: $id) { data { id attributes {
      kind archived decisionName
      newname newNameKind newpubdes newprides newFlink newWlink timtoM
      newCodeLicense newCodeLicenseYears
      newSlug newLook newPlaybook
      playbookDoc { data { id attributes { body } } }
      newpic { data { id } }
      valluesadd { data { id } }
      valluesles { data { id } }
      vots { what why ide order zman users_permissions_user { data { id } } }
      negodes { name des rechdes newHours pic { data { id } } }
      timegrama { data { id attributes { done } } }
      projects { data { id attributes {
        restime projectName nameKind publicDescription descripFor fblink linkToWebsite
        codeLicense codeLicenseOpenYears slug look
        profilePic { data { id } }
        user_1s(pagination: { limit: -1 }) { data { id } }
      } } }
    } } }
  }`,

  decisionRoundCounter: `mutation DecisionRoundCounter(
    $id: ID!
    $newname: String
    $newNameKind: String
    $newpubdes: String
    $newprides: String
    $newFlink: String
    $newWlink: String
    $timtoM: String
    $newCodeLicense: String
    $newCodeLicenseYears: Int
    $newpic: ID
    $newSlug: String
    $newLook: JSON
    $newPlaybook: String
    $valluesadd: [ID]
    $valluesles: [ID]
    $vots: [ComponentProjectsVotsInput]
    $negodes: [ComponentProjectsNegodesInput]
  ) {
    updateDecision(id: $id, data: {
      newname: $newname
      newNameKind: $newNameKind
      newpubdes: $newpubdes
      newprides: $newprides
      newFlink: $newFlink
      newWlink: $newWlink
      timtoM: $timtoM
      newCodeLicense: $newCodeLicense
      newCodeLicenseYears: $newCodeLicenseYears
      newpic: $newpic
      newSlug: $newSlug
      newLook: $newLook
      newPlaybook: $newPlaybook
      valluesadd: $valluesadd
      valluesles: $valluesles
      vots: $vots
      negodes: $negodes
    }) { data { id } }
  }`
};
