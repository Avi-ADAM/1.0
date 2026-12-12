/**
 * The visitor's rikma, kept for them (docs/inprogress/PLAN_EXHIBITION_MODE.md §7).
 *
 * What `prepareSignup` does for an agent's draft, minus the one thing a fair
 * visitor has not given: their name and email. The draft is saved as a
 * `pending` assistant session with no owner and no claim email; the link that
 * goes on the QR carries a signup token with empty name and email, which the
 * person fills on their own phone, on the agreement screen — the claim is by
 * the token's session id (agent-sign), never by email.
 *
 * Nothing is created on 1lev1 until they sign. An unclaimed draft is deleted
 * by the existing `assistant-cleanup` cron once `claimExpiresAt` passes.
 */
import { CODES } from '$lib/i18n/locales.js';
import { blueprintToState, parseBlueprint } from '$lib/assistant/blueprint.js';
import { createSession, setShare, type StrapiLike } from '$lib/server/assistant/session.js';
import { mintSignupToken } from '$lib/server/assistant/signupToken.js';
import { MAX_PUBLIC_ROWS } from '$lib/server/assistant/prepareSignup.js';
import { cleanMeta, exhibitSourceText } from './meta';

/** How long the QR keeps working — the fair, and the weeks after it. */
export const EXHIBIT_DRAFT_DAYS = 30;
/**
 * A draft from /play goes straight into the signup in the same tab, so it
 * needs to outlive only an interrupted signup (the confirmation mail, a
 * phone put down for the evening), not a fair and the weeks after it.
 */
export const PLAY_DRAFT_DAYS = 7;
const DAY = 86_400_000;
const LANGS: string[] = [...CODES];

export type ExhibitDraft =
  | { ok: true; sessionId: string; shareKey: string; token: string; expiresAt: string }
  | { ok: false; reason: 'invalid' | 'too-big' };

export async function createExhibitDraft(
  raw: unknown,
  lang: unknown,
  deps: { strapi: StrapiLike; fetch?: typeof fetch; now?: Date },
  /** Where the idea came from and the visitor's own words (§9 G1) — kept for the lead. */
  meta: unknown = null,
  /** The fair's kiosk, or the public page of the same story (§10). */
  origin: 'kiosk' | 'play' = 'kiosk'
): Promise<ExhibitDraft> {
  const bp = parseBlueprint(raw);
  if (!bp.ok) return { ok: false, reason: 'invalid' };
  const v = bp.value;
  if (v.fields.track !== 'idea' || v.partners.length) return { ok: false, reason: 'invalid' };
  if (v.products.length + v.missions.length + v.resources.length > MAX_PUBLIC_ROWS) return { ok: false, reason: 'too-big' };

  const now = deps.now ?? new Date();
  const days = origin === 'play' ? PLAY_DRAFT_DAYS : EXHIBIT_DRAFT_DAYS;
  const until = new Date(now.getTime() + days * DAY).toISOString();
  const language = typeof lang === 'string' && LANGS.includes(lang) ? lang : 'he';

  const row = await createSession(
    deps.strapi,
    {
      userId: null,
      kind: 'rikma',
      status: 'pending',
      state: blueprintToState(v, { origin: 'agent' }).state,
      startedVia: 'agent',
      lang: language,
      sourceText: exhibitSourceText(v.fields.name, cleanMeta(meta), origin),
      claimEmail: null,
      claimExpiresAt: until
    },
    deps.fetch
  );
  const shareKey = (await setShare(deps.strapi, row.id, { expiresAt: until }, deps.fetch))!;
  const token = mintSignupToken(
    { sid: row.id, name: '', email: '', countryIds: [], intent: 'idea', lang: language },
    now.getTime(),
    undefined,
    days * DAY
  );
  return { ok: true, sessionId: row.id, shareKey, token, expiresAt: until };
}
