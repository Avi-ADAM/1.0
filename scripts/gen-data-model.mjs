/**
 * Writes `src/lib/dataLayer/model.generated.json`: the content model the data
 * engine reads by, taken from the schema.json files of the Strapi repo (1.0b).
 *
 *   node scripts/gen-data-model.mjs            write
 *   node scripts/gen-data-model.mjs --check    fail when the file is out of date
 *
 * Physical names (tables, columns, link tables) are worked out here, once, with
 * the same lodash the Strapi repo installs, following createJoinTable() of
 * @strapi/database 4.26. So the engine itself holds no naming rules, and a name
 * that differs from the database is visible in a diff of the JSON.
 *
 * An attribute Strapi keeps out of its GraphQL types (private, password, a
 * relation to an admin table) is left out: the engine cannot select, filter or
 * sort by a field it has never heard of.
 *
 * What only a write needs (defaults, required, unique, limits, which side of a
 * relation gives way) goes to a second file, `rules.generated.json`, so a device
 * that only reads does not carry it. A private field is there too: the server
 * may write it, and still nothing can read it. A password is in neither.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const REPO = resolve(process.env.STRAPI_REPO ?? '../1.0b');
const OUT = resolve('src/lib/dataLayer/model.generated.json');
const RULES = resolve('src/lib/dataLayer/rules.generated.json');
if (!existsSync(join(REPO, 'src/api'))) {
  console.error(`No Strapi repo at ${REPO}. Set STRAPI_REPO.`);
  process.exit(2);
}
const _ = createRequire(join(REPO, 'package.json'))('lodash');
const snake = _.snakeCase;
const pascal = (s) => _.upperFirst(_.camelCase(s));
const json = (f) => JSON.parse(readFileSync(f, 'utf8'));
const dirs = (d) => (existsSync(d) ? readdirSync(d).sort() : []);

/** @type {Map<string, any>} */
const models = new Map();

function add(uid, s, type, component = false) {
  const attrs = { ...s.attributes };
  const dp = !!s.options?.draftAndPublish;
  const i18n = !!s.pluginOptions?.i18n?.localized;
  if (!component) {
    attrs.createdAt = { type: 'datetime' };
    attrs.updatedAt = { type: 'datetime' };
    if (dp) attrs.publishedAt = { type: 'datetime' };
    if (i18n) {
      attrs.locale = { type: 'string' };
      attrs.localizations = { type: 'relation', relation: 'oneToMany', target: uid };
    }
  }
  models.set(uid, {
    uid, type, component, dp, i18n, attrs,
    table: s.collectionName,
    singular: s.info.singularName ?? uid.split('.').pop(),
    plural: s.info.pluralName,
    single: s.kind === 'singleType'
  });
}

for (const a of dirs(join(REPO, 'src/api'))) {
  for (const t of dirs(join(REPO, 'src/api', a, 'content-types'))) {
    const f = join(REPO, 'src/api', a, 'content-types', t, 'schema.json');
    if (!existsSync(f)) continue;
    const s = json(f);
    add(`api::${a}.${s.info.singularName}`, s, pascal(s.info.singularName));
  }
}
for (const c of dirs(join(REPO, 'src/components'))) {
  for (const f of dirs(join(REPO, 'src/components', c))) {
    const n = f.replace(/\.json$/, '');
    add(`${c}.${n}`, json(join(REPO, 'src/components', c, f)), `Component${pascal(c)}${pascal(n)}`, true);
  }
}
const userDir = join(REPO, 'src/extensions/users-permissions/content-types');
const user = dirs(userDir).find((x) => x.toLowerCase() === 'user');
add('plugin::users-permissions.user', json(join(userDir, user, 'schema.json')), 'UsersPermissionsUser');
// Strapi's own two tables the site reads; their schemas live inside the packages.
add('plugin::users-permissions.role', {
  collectionName: 'up_roles',
  info: { singularName: 'role', pluralName: 'roles' },
  attributes: { name: { type: 'string' }, description: { type: 'string' }, type: { type: 'string' } }
}, 'UsersPermissionsRole');
add('plugin::upload.file', {
  collectionName: 'files',
  info: { singularName: 'file', pluralName: 'files' },
  attributes: Object.fromEntries(Object.entries({
    name: 'string', alternativeText: 'string', caption: 'string', width: 'integer', height: 'integer',
    formats: 'json', hash: 'string', ext: 'string', mime: 'string', size: 'decimal', url: 'string',
    previewUrl: 'string', provider: 'string', provider_metadata: 'json'
  }).map(([k, type]) => [k, { type }]))
}, 'UploadFile');

/**
 * Where a relation is stored: `link` table, `from` this row, `to` the other, `ord` its order,
 * and `back`, its place in the list the other side keeps.
 */
function relation(m, k) {
  const a = m.attrs[k];
  const t = models.get(a.target);
  if (!t) return null;
  const many = /Many$/.test(a.relation);
  if (k === 'localizations') {
    const id = snake(`${m.singular}_id`);
    return { link: snake(`${m.table}_localizations_links`), from: id, to: `inv_${id}`, ord: snake(`${m.singular}_order`), many };
  }
  let [O, ok, T, oa, inverse] = [m, k, t, a, false];
  if (a.mappedBy) [O, ok, T, oa, inverse] = [t, a.mappedBy, m, t.attrs[a.mappedBy], true];
  if (!oa) return null;
  const join1 = snake(`${O.singular}_id`);
  let join2 = snake(`${T.singular}_id`);
  if (join1 === join2) join2 = `inv_${join2}`;
  const ord1 = snake(`${T.singular}_order`);
  let ord2 = snake(`${O.singular}_order`);
  if (oa.relation === 'manyToMany' && ord1 === ord2) ord2 = `inv_${ord2}`;
  const link = snake(`${O.table}_${ok}_links`);
  return inverse
    ? { link, from: join2, to: join1, ord: /^many/.test(oa.relation) ? ord2 : null, back: /Many$/.test(oa.relation) ? ord1 : null, many }
    : { link, from: join1, to: join2, ord: many ? ord1 : null, back: /^many/.test(a.relation) && a.inversedBy ? ord2 : null, many };
}

/** What a write must hold to, for one attribute; null when there is nothing to say. */
function rule(m, k) {
  const a = m.attrs[k];
  const r = {};
  if (a.default !== undefined) r.d = a.default;
  if (a.required) r.r = 1;
  if (a.unique || a.type === 'uid') r.u = 1;
  if (a.enum) r.e = a.enum;
  for (const [from, to] of [['min', 'min'], ['max', 'max'], ['minLength', 'lo'], ['maxLength', 'hi'], ['regex', 'rx']]) {
    if (a[from] !== undefined) r[to] = a[from];
  }
  if (a.private && !['relation', 'component', 'media'].includes(a.type)) r.p = { t: a.type, c: snake(k) };
  if (a.type === 'relation' && k !== 'localizations') {
    r.k = a.relation;
    if (a.mappedBy ?? a.inversedBy) r.b = 1; // the other side sees this link too
    const back = relation(m, k)?.back;
    if (back) r.inv = back; // a new link goes last in the other side's list
  }
  return Object.keys(r).length ? r : null;
}

const out = {};
const rules = {};
for (const m of [...models.values()].sort((a, b) => (a.uid < b.uid ? -1 : 1))) {
  const attrs = {};
  for (const [k, a] of Object.entries(m.attrs)) {
    const r = a.type === 'password' ? null : rule(m, k);
    if (r) (rules[m.uid] ??= {})[k] = r;
    if (a.private || a.type === 'password') continue;
    if (a.type === 'relation') {
      const where = relation(m, k);
      if (where) {
        const { back: _back, ...stored } = where; // only a write asks for it
        attrs[k] = { t: 'relation', of: a.target, ...stored };
      }
    } else if (a.type === 'component') attrs[k] = { t: 'component', of: a.component, many: !!a.repeatable };
    else if (a.type === 'media') attrs[k] = { t: 'media', of: 'plugin::upload.file', many: !!a.multiple };
    else attrs[k] = { t: a.type, c: snake(k) };
  }
  const prefix = m.uid.startsWith('plugin::') ? `${m.uid.split('::')[1].split('.')[0]}-` : '';
  out[m.uid] = {
    table: m.table,
    type: m.type,
    ...(m.component ? { component: true } : { one: _.camelCase(prefix + m.singular), many: _.camelCase(prefix + m.plural) }),
    ...(m.dp && { dp: true }),
    ...(m.i18n && { i18n: true }),
    ...(m.single && { single: true }),
    attrs
  };
}

// One attribute per line: a schema change reads as itself in a diff.
const body = Object.entries(out).map(([uid, { attrs, ...head }]) => {
  const lines = Object.entries(attrs).map(([k, a]) => `      ${JSON.stringify(k)}: ${JSON.stringify(a)}`);
  return `  ${JSON.stringify(uid)}: {\n    ${JSON.stringify(head).slice(1, -1)},\n    "attrs": {\n${lines.join(',\n')}\n    }\n  }`;
});
const text = `{\n${body.join(',\n')}\n}\n`;

const ruleText = `{\n${Object.entries(rules).map(([uid, r]) =>
  `  ${JSON.stringify(uid)}: {\n${Object.entries(r).map(([k, x]) => `    ${JSON.stringify(k)}: ${JSON.stringify(x)}`).join(',\n')}\n  }`
).join(',\n')}\n}\n`;

const holds = (file, want) => existsSync(file) && readFileSync(file, 'utf8').replace(/\r\n/g, '\n') === want;
const same = holds(OUT, text) && holds(RULES, ruleText);
if (process.argv.includes('--check')) {
  if (!same) {
    console.error('The data model is out of date with 1.0b. Run: npm run data:model');
    process.exit(1);
  }
  console.log('Data model is up to date.');
} else {
  if (!same) {
    writeFileSync(OUT, text);
    writeFileSync(RULES, ruleText);
  }
  const list = Object.values(out);
  console.log(`${list.filter((m) => !m.component).length} tables, ${list.filter((m) => m.component).length} components, ${list.reduce((n, m) => n + Object.keys(m.attrs).length, 0)} attributes${same ? ' (unchanged)' : ''}`);
}
