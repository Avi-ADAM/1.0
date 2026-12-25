// A member's own AI key for the chat (docs/done/PLAN_OWN_AI_KEY.md): the
// `ai-key` collection 1.0b adds. `cipher` is an AES-GCM envelope only the site's
// server opens. Server-only (serviceAdmin in qidsAccess.js), run by
// $lib/server/ai/ownKey/store — never through sendToSer, which prints answers.
// The envelope's variable is named `cipher` on purpose: StrapiClient keeps a
// variable of that name out of its logs and errors.

export const ownAiKeyQids = {
  ownAiKeyRead: `query OwnAiKeyRead($userId: String!) {
    aiKeys(filters: { userId: { eq: $userId } }, sort: ["id:asc"], pagination: { limit: 1 }) {
      data { id attributes { userId provider cipher last4 testedAt } }
    }
  }`,

  ownAiKeyCreate: `mutation OwnAiKeyCreate($userId: String!, $provider: String!, $cipher: String!, $last4: String!, $testedAt: DateTime) {
    createAiKey(data: { userId: $userId, provider: $provider, cipher: $cipher, last4: $last4, testedAt: $testedAt }) { data { id } }
  }`,

  ownAiKeyUpdate: `mutation OwnAiKeyUpdate($id: ID!, $provider: String!, $cipher: String!, $last4: String!, $testedAt: DateTime) {
    updateAiKey(id: $id, data: { provider: $provider, cipher: $cipher, last4: $last4, testedAt: $testedAt }) { data { id } }
  }`,

  ownAiKeyDelete: `mutation OwnAiKeyDelete($id: ID!) {
    deleteAiKey(id: $id) { data { id } }
  }`
};
