/**
 * The heart's data, asked for in parts that run side by side.
 *
 * `83levMainUserQuery` asked for everything in one request: 15–30 s for a
 * member of many rikmas, and the server gives up at 30. Each entry here is one
 * request instead, carrying some of 83's fields — on the user, and on each of
 * their rikmas. The query texts are cut out of 83 itself
 * (src/routes/api/send/qidsLevParts.js), and `mergeLevParts` puts the answers
 * back into the exact shape 83 answers in, so the extractors know nothing
 * about it.
 *
 * Every field of 83 belongs to exactly one part (`qidsLevParts.test.ts` fails
 * otherwise): a field added to 83 has to be given a part here. Grouped by what
 * each field costs, measured on a member of 54 rikmas on 2026-12-23: the three
 * heavy ones (a rikma's asks 7 s, sheiruts 5.5 s, maaps 4 s) are apart, the
 * light ones share.
 */

/** Who the member is and what their rikmas are called — every card needs it. */
export const LEV_BASE_PART = '83levPartBase';

/** @type {Record<string, { user: readonly string[], project: readonly string[] }>} */
export const LEV_PARTS = {
  [LEV_BASE_PART]: {
    user: [
      'username',
      'nameLatin',
      'nameArabic',
      'nameCyrillic',
      'nameHebrew',
      'haskama',
      'hervachti',
      'profilePic',
      'askeds',
      'declined',
      'skills',
      'tafkidims',
      'work_ways',
      'sps',
      'welcom_tops'
    ],
    project: ['projectName', 'currencyCode', 'restime', 'user_1s', 'profilePic']
  },
  '83levPartCandidates': { user: [], project: ['asks'] },
  '83levPartSales': { user: ['sheiruts'], project: ['sheiruts'] },
  '83levPartOffers': { user: [], project: ['maaps', 'finiapruvals'] },
  '83levPartResources': { user: [], project: ['pmashes', 'askms', 'askwants'] },
  '83levPartVotes': {
    user: [],
    project: ['decisions', 'pendms', 'tosplits', 'halukas', 'sheirutpends']
  },
  '83levPartMine': { user: ['ratsons', 'asks', 'askms', 'mesimabetahaliches'], project: [] }
};

/** @typedef {{ data?: any, errors?: any[] }} LevAnswer */

/**
 * The parts' answers as one answer of 83.
 *
 * The base part says which rikmas there are, and in what order; what another
 * part says about a rikma is added to it. A part that has not arrived is simply
 * absent, and its fields with it.
 *
 * @param {Record<string, LevAnswer | undefined>} answers by qid
 * @returns {LevAnswer}
 */
export function mergeLevParts(answers) {
  const errors = Object.values(answers).flatMap((a) => a?.errors ?? []);
  const withErrors = errors.length > 0 ? { errors } : {};
  const base = answers[LEV_BASE_PART]?.data?.usersPermissionsUser?.data;
  if (!base) return { data: { usersPermissionsUser: { data: null } }, ...withErrors };

  const attributes = { ...base.attributes };
  const rikmas = (base.attributes?.projects_1s?.data ?? []).map((/** @type {any} */ p) => ({
    ...p,
    attributes: { ...p.attributes }
  }));
  const byId = new Map(rikmas.map((/** @type {any} */ p) => [String(p.id), p]));

  for (const [qid, answer] of Object.entries(answers)) {
    if (qid === LEV_BASE_PART) continue;
    const { projects_1s, ...own } = answer?.data?.usersPermissionsUser?.data?.attributes ?? {};
    Object.assign(attributes, own);
    for (const p of projects_1s?.data ?? []) {
      const rikma = byId.get(String(p.id));
      if (rikma) Object.assign(rikma.attributes, p.attributes);
    }
  }
  attributes.projects_1s = { ...base.attributes?.projects_1s, data: rikmas };

  return { data: { usersPermissionsUser: { data: { ...base, attributes } } }, ...withErrors };
}
