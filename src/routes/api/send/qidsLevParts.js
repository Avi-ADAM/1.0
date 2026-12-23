// The heart's big read (`83levMainUserQuery`), cut into parts that run side by
// side. One text for everything took Strapi 15–30 s for a member of many
// rikmas, and /api/send gives up at 30: the heart then kept showing the copy
// this device had saved.
//
// The parts are *cut out of* 83 here and never written by hand, so a field
// added to 83 is in them the same moment and the two cannot drift. Which field
// goes to which part: LEV_PARTS in src/lib/utils/levParts.js, which also puts
// the answers back together. Dependency-free, like qids.js.

import { LEV_PARTS } from '../../../lib/utils/levParts.js';

/**
 * The index just past the bracket that closes the one at `open`. Skips strings
 * and `#` comments, where a bracket means nothing.
 *
 * @param {string} text
 * @param {number} open
 */
function closeOf(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      i = text.indexOf('"', i + 1);
      if (i < 0) break;
    } else if (c === '#') {
      const end = text.indexOf('\n', i);
      if (end < 0) break;
      i = end;
    } else if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  throw new Error('[qidsLevParts] unbalanced query text');
}

/**
 * The fields directly inside a selection set, each with its own text
 * (arguments and nested block included).
 *
 * @param {string} body the text between a selection set's braces
 * @returns {Map<string, string>}
 */
export function fieldsOf(body) {
  /** @type {Map<string, string>} */
  const fields = new Map();
  let i = 0;
  const skipBlank = () => {
    for (;;) {
      while (i < body.length && /[\s,]/.test(body[i])) i++;
      if (body[i] !== '#') return;
      const end = body.indexOf('\n', i);
      i = end < 0 ? body.length : end;
    }
  };
  for (;;) {
    skipBlank();
    if (i >= body.length) return fields;
    const start = i;
    const name = /^[A-Za-z_]\w*/.exec(body.slice(i, i + 200))?.[0];
    if (!name) throw new Error(`[qidsLevParts] not a plain field: ${body.slice(i, i + 40)}`);
    if (fields.has(name)) throw new Error(`[qidsLevParts] ${name} is selected twice`);
    i += name.length;
    let end = i;
    for (const bracket of ['(', '{']) {
      skipBlank();
      if (body[i] === bracket) end = i = closeOf(body, i);
    }
    if (body[i] === ':') throw new Error(`[qidsLevParts] an alias is not supported: ${name}`);
    fields.set(name, body.slice(start, end));
  }
}

/**
 * What is inside the block of the field at `path`, walking down from `body`.
 *
 * @param {string} body
 * @param {string[]} path
 */
function blockAt(body, path) {
  for (const name of path) {
    const text = fieldsOf(body).get(name);
    if (!text) throw new Error(`[qidsLevParts] ${name} is not in the query`);
    let i = name.length;
    while (/\s/.test(text[i])) i++;
    if (text[i] === '(') i = closeOf(text, i);
    body = text.slice(text.indexOf('{', i) + 1, -1);
  }
  return body;
}

/**
 * The fields of the main query, on the user and on each of their rikmas.
 *
 * @param {string} mainQuery
 */
export function levMainFields(mainQuery) {
  const open = mainQuery.indexOf('{');
  const user = blockAt(mainQuery.slice(open + 1, closeOf(mainQuery, open) - 1), [
    'usersPermissionsUser',
    'data',
    'attributes'
  ]);
  const userFields = fieldsOf(user);
  const projectFields = fieldsOf(blockAt(user, ['projects_1s', 'data', 'attributes']));
  userFields.delete('projects_1s');
  return { userFields, projectFields };
}

/**
 * @param {string} mainQuery the text of 83levMainUserQuery
 * @returns {Record<string, string>} qid → query text
 */
export function levPartQids(mainQuery) {
  const { userFields, projectFields } = levMainFields(mainQuery);
  /** @param {Map<string, string>} from @param {readonly string[]} names */
  const pick = (from, names) =>
    names.map((name) => {
      const text = from.get(name);
      if (!text) throw new Error(`[qidsLevParts] ${name} is not in the main query`);
      return text;
    });

  /** @type {Record<string, string>} */
  const out = {};
  for (const [qid, part] of Object.entries(LEV_PARTS)) {
    const user = pick(userFields, part.user);
    const project = pick(projectFields, part.project);
    if (project.length > 0) {
      user.push(`projects_1s { data { id attributes {\n${project.join('\n')}\n} } }`);
    }
    out[qid] = `query ${qid.replace(/^\d+l/, 'L')}($idL: ID!) {
  usersPermissionsUser(id: $idL) { data { id attributes {
${user.join('\n')}
  } } }
}`;
  }
  return out;
}
