// Merging two rows of the shared catalog (docs/inprogress/PLAN_UGC_TRANSLATION.md §19).
// Spread into `qids` in qids.js; dependency-free for the same reason qids.js is.
//
// serviceAdmin-only in qidsAccess.js, and used by the `mergeVocab` action alone: these
// move skills, roles, values and work-ways between members' profiles, missions and rikmas.

import { VOCAB_LINKS } from './vocabLinks.js';

/** One page of everything a row is linked to, drafts included: a link that is not read here would be lost. */
const linksQuery = (/** @type {string} */ entity) => {
  const { type, field, links } = VOCAB_LINKS[entity];
  const parts = Object.entries(links).map(
    ([rel, drafts]) =>
      `${rel}(pagination: { start: $start, limit: $limit }${drafts ? ', publicationState: PREVIEW' : ''}) { data { id } }`
  );
  return `query Vocab${type}Links($id: ID!, $start: Int!, $limit: Int!) {
    ${entity}(id: $id) {
      data { id attributes {
        ${field} publishedAt
        ${parts.join('\n        ')}
      } }
    }
  }`;
};

const linksMutation = (/** @type {string} */ entity) => {
  const { type } = VOCAB_LINKS[entity];
  return `mutation Update${type}Links($id: ID!, $data: ${type}Input!) {
    update${type}(id: $id, data: $data) { data { id } }
  }`;
};

export const vocabMergeQids = {
  '502skillLinks': linksQuery('skill'),
  '503roleLinks': linksQuery('tafkidim'),
  '504workWayLinks': linksQuery('workWay'),
  '505valueLinks': linksQuery('vallue'),
  '506updateSkillLinks': linksMutation('skill'),
  '507updateRoleLinks': linksMutation('tafkidim'),
  '508updateWorkWayLinks': linksMutation('workWay'),
  '509updateValueLinks': linksMutation('vallue')
};
