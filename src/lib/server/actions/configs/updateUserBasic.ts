import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { STRAPI_GRAPHQL } from '$lib/server/strapiUrl.js';
import { normalizeCode } from '$lib/money/currencies.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { checkOwnName, NAME_FIELD, type NameScript } from '$lib/translation/displayName.js';
import { PROFILE_LANGS } from '$lib/translation/storable.js';

/**
 * Update the current user's basic profile fields and settings.
 *
 * Replaces the old client-side axios PUT to `/api/users/:id` (which exposed the
 * JWT). The target user is taken from the JWT context, never from a client id.
 * Uses GraphQL variables so free-text fields are escaped safely.
 *
 * Client sends any subset of:
 *   { username, bio, frd, lang, autoTranslate, fblink, twiterlink,
 *     nameLatin, nameArabic, nameCyrillic, nameHebrew,
 *     discordlink, githublink, preferCards, noMail, hidePresence, findableByAgents, location }
 *
 * `autoTranslate` is the UGC-translation preference (PLAN_UGC_TRANSLATION §4.4).
 * It lives in localStorage for the first paint and is mirrored here so it
 * follows the account across devices — this is the single write path for it;
 * `src/lib/stores/autoTranslate.js` calls this action and nothing else.
 *
 * `location` mirrors LocationPicker's value shape ({ location_mode, lat, lng,
 * radius, location_hint }) and is stored as the user's single-point entry in
 * the repeatable `location` component (ComponentNewLocation[]).
 *
 * Emits a socket notification to the user's own devices so every open profile
 * tab refreshes.
 */
const LOCATION_MODES = ['online', 'onsite', 'hybrid', 'unspecified'];

function normalizeLocationInput(input: unknown): Record<string, unknown> | null {
  if (!input || typeof input !== 'object') return null;
  const src = input as Record<string, unknown>;

  const hasPoint =
    typeof src.lat === 'number' && Number.isFinite(src.lat) &&
    typeof src.lng === 'number' && Number.isFinite(src.lng);
  const hasMode = LOCATION_MODES.includes(src.location_mode as string) && src.location_mode !== 'unspecified';
  const hasHint = typeof src.location_hint === 'string' && src.location_hint.trim().length > 0;

  // A bare default radius with nothing else set (the widget's initial state)
  // is not a real location — don't manufacture an entry for it.
  if (!hasPoint && !hasMode && !hasHint) return null;

  const loc: Record<string, unknown> = {};
  if (LOCATION_MODES.includes(src.location_mode as string)) loc.location_mode = src.location_mode;
  if (hasPoint) {
    loc.lat = src.lat;
    loc.lng = src.lng;
    // A radius read back from Strapi (Long) is a string; dropping it would lose the saved range.
    const radius = Number(src.radius);
    if (Number.isFinite(radius) && radius > 0) loc.radius = Math.round(radius);
  }
  if (hasHint) loc.location_hint = (src.location_hint as string).trim();
  return loc;
}

const handler: ActionExecutionHandler = async (params, context) => {
  const userId = context.userId as string;
  const jwt = context.jwt as string;
  const f = context.fetch as typeof fetch;

  // Build the `data: { ... }` GraphQL fragment from only the provided fields,
  // following the proven inline-mutation pattern (see migration notes).
  //
  // String fields → JSON.stringify (valid GraphQL string literal, escapes
  // quotes/backslashes/newlines). Enum fields (frd, lang per
  // src/generated/graphql.ts UsersPermissionsUserInput) must be emitted
  // UNQUOTED and are whitelisted to prevent injection.
  const lines: string[] = [];

  const strFields = ['username', 'bio', 'fblink', 'twiterlink', 'discordlink', 'githublink'];
  for (const key of strFields) {
    if (params[key] !== undefined) {
      lines.push(`${key}: ${JSON.stringify(params[key] ?? '')}`);
    }
  }

  // Enum fields — only emit if the value is a known member
  const FRD_VALUES = ['fri', 'mon', 'na', 'shabat', 'sun', 'teh', 'thu', 'wen'];
  // The site locales Enum_Userspermissionsuser_Lang holds. A locale the enum
  // lacks would refuse the whole save, so it stays out and the `lang` cookie
  // carries it ($lib/translation/storable).
  const LANG_VALUES = PROFILE_LANGS;
  if (params.frd !== undefined && FRD_VALUES.includes(params.frd)) {
    lines.push(`frd: ${params.frd}`);
  }
  if (params.lang !== undefined && LANG_VALUES.includes(params.lang)) {
    lines.push(`lang: ${params.lang}`);
  }
  // Enum_Userspermissionsuser_Autotranslate. Kept in step with
  // AUTO_TRANSLATE_VALUES in $lib/stores/autoTranslate.js.
  const AUTO_TRANSLATE_VALUES = ['off', 'onDemand', 'always'];
  if (params.autoTranslate !== undefined && AUTO_TRANSLATE_VALUES.includes(params.autoTranslate)) {
    lines.push(`autoTranslate: ${params.autoTranslate}`);
  }

  // The reader's display currency (PLAN_MULTI_CURRENCY D-C9). An ISO code or
  // nothing: a string field, so it is validated here rather than by an enum.
  if (params.currency !== undefined) {
    const code = normalizeCode(params.currency);
    if (code) lines.push(`currency: ${JSON.stringify(code)}`);
  }

  // The member's own spelling of their name per script (PLAN_UGC_TRANSLATION
  // §18). Validated here, not trusted from the form: a field holds only its own
  // script, and empty clears it. Only fields the client sent are touched — and
  // only those are read back, so a save without them keeps working against a
  // backend that does not have the fields yet.
  const nameFieldsSent: string[] = [];
  for (const [script, field] of Object.entries(NAME_FIELD) as Array<[NameScript, string]>) {
    if (params[field] === undefined) continue;
    const check = checkOwnName(params[field], script);
    if (check.ok === false) throw new Error(`invalid ${field}: ${check.reason}`);
    lines.push(`${field}: ${check.value === null ? 'null' : JSON.stringify(check.value)}`);
    nameFieldsSent.push(field);
  }

  if (params.preferCards !== undefined) lines.push(`preferCards: ${!!params.preferCards}`);
  if (params.noMail !== undefined) lines.push(`noMail: ${!!params.noMail}`);
  // "Who is here" in the moach: off = not seen and not seeing (/api/v1/presence/ticket).
  if (params.hidePresence !== undefined) lines.push(`hidePresence: ${!!params.hidePresence}`);
  // Findable by other people's agents (PLAN_MCP_PARTNER_INTEGRATION P1.5): opt-in, the person's own switch.
  if (params.findableByAgents !== undefined) lines.push(`findableByAgents: ${!!params.findableByAgents}`);
  // "I understood — don't show again" on the value-is-not-a-wage notice (ValueNotice.svelte).
  if (params.valueNoticeSeen !== undefined) lines.push(`valueNoticeSeen: ${!!params.valueNoticeSeen}`);

  // location is a nested component — passed as a GraphQL variable rather than
  // interpolated, since it carries free-text (location_hint) and numbers.
  const variables: Record<string, unknown> = {};
  const varDefs: string[] = [];
  if (params.location !== undefined) {
    const normalized = normalizeLocationInput(params.location);
    varDefs.push('$location: [ComponentNewLocationInput]');
    variables.location = normalized ? [normalized] : [];
    lines.push('location: $location');
  }

  if (lines.length === 0) {
    // Nothing to update — skip the round-trip
    return {
      data: { attributes: {} },
      notifyUserIds: [userId],
      updateStrategy: { type: 'none' }
    };
  }

  const res = await f(STRAPI_GRAPHQL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt}` },
    body: JSON.stringify({
      query: `mutation${varDefs.length ? `(${varDefs.join(', ')})` : ''} {
        updateUsersPermissionsUser(id: ${userId}, data: { ${lines.join(', ')} }) {
          data {
            attributes {
              username bio frd lang autoTranslate${params.currency !== undefined ? " currency" : ""}${params.hidePresence !== undefined ? " hidePresence" : ""}${params.findableByAgents !== undefined ? " findableByAgents" : ""}${params.valueNoticeSeen !== undefined ? " valueNoticeSeen" : ""}${nameFieldsSent.length ? " " + nameFieldsSent.join(" ") : ""} preferCards noMail
              fblink twiterlink discordlink githublink
              location { location_mode lat lng radius location_hint }
            }
          }
        }
      }`,
      variables
    })
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);

  return {
    data: json.data.updateUsersPermissionsUser.data,
    notifyUserIds: [userId],
    updateStrategy: { type: 'partialUpdate', config: { dataKeys: ['app:meProfile'] } }
  };
};

export const updateUserBasicConfig: ActionConfig = {
  key: 'updateUserBasic',
  description: 'Update the current user basic info and settings (username, bio, links, prefs)',
  graphqlOperation: handler,
  paramSchema: {
    username: { type: 'string', required: false },
    bio: { type: 'string', required: false },
    frd: { type: 'string', required: false },
    lang: { type: 'string', required: false },
    autoTranslate: { type: 'string', required: false },
    currency: { type: 'string', required: false, description: 'ISO-4217 display currency' },
    fblink: { type: 'string', required: false },
    twiterlink: { type: 'string', required: false },
    discordlink: { type: 'string', required: false },
    githublink: { type: 'string', required: false },
    nameLatin: { type: 'string', required: false, description: 'Own spelling of the name in Latin script (en, es); empty clears' },
    nameArabic: { type: 'string', required: false, description: 'Own spelling of the name in Arabic script; empty clears' },
    nameCyrillic: { type: 'string', required: false, description: 'Own spelling of the name in Cyrillic script; empty clears' },
    nameHebrew: { type: 'string', required: false, description: 'Own spelling of the name in Hebrew script; empty clears' },
    preferCards: { type: 'boolean', required: false },
    noMail: { type: 'boolean', required: false },
    hidePresence: { type: 'boolean', required: false, description: 'Switch moach presence off (symmetric)' },
    findableByAgents: { type: 'boolean', required: false, description: 'Opt in to being found by skill or role by the agents of other people (MCP)' },
    valueNoticeSeen: { type: 'boolean', required: false, description: 'The member read the "value, not a wage" notice and asked not to see it again' },
    location: {
      type: 'object',
      required: false,
      description: "User's primary location point (location_mode, lat, lng, radius, location_hint)"
    }
  },
  authRules: [{ type: 'jwt', errorMessage: 'You must be logged in to update your profile' }],
  notification: {
    recipients: { type: 'specificUsers', config: { userIdsParam: 'notifyUserIds', excludeSender: false } },
    templates: {
      title: { he: 'הפרופיל עודכן', en: 'Profile updated', ar: 'تم تحديث الملف الشخصي' },
      body: { he: 'פרטי הפרופיל שלך עודכנו', en: 'Your profile details were updated', ar: 'تم تحديث تفاصيل ملفك الشخصي' }
    },
    // The member's own devices, so every open profile follows.
    intent: 'ambient',
    metadata: { type: 'profile', url: 'me' }
  },
  updateStrategy: { type: 'partialUpdate', config: { dataKeys: ['app:meProfile'] } },

  realtime: {
    scopes: (_p, _r, ctx) =>
      scopeList([scope('user', ctx.userId)]),
    audience: 'self',
  },
};
