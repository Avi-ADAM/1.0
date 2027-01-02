/**
 * The one way the app reports a funnel event (docs/done/PLAN_INHOUSE_ANALYTICS.md).
 *
 * Events go to our own Umami (pulse.1lev1.com) and nowhere else. Nothing in the
 * app touches `window.umami` directly — only this.
 *
 * The allow-list is the privacy guarantee, not a nicety: an event name or a
 * property key that is not listed below is dropped, and every value must be a
 * short enum-like string, a number or a boolean. So a name, an email, a user
 * id or a signup token cannot reach the analytics store, whatever a call site
 * passes. Adding an event means adding it here, on purpose.
 *
 * Never throws and never awaits: analytics must not be able to break a click.
 */

/** @type {Readonly<Record<string, readonly string[]>>} event → allowed property keys */
export const EVENTS = Object.freeze({
  /**
   * Moved between two rooms of the menu ($lib/nav/siteMap ids). `how` = menu | row | plus | all |
   * name, the last being a link inside a page. Never which deal, rikma or person.
   */
  nav_move: ['from', 'to', 'how'],
  /** A click on the home page — the step after "arrived and left without one". */
  home_cta: ['cta'],
  /** /ask-your-agent: copied the text for their own agent; with a need written or not. */
  agent_prompt_copy: ['filled'],
  /** A request opened from a link an agent built (`via` = agent | mcp). Never its words. */
  wish_link_open: ['via'],
  /** Such a request was sent. */
  wish_link_sent: ['via'],
  // A living wish (docs/inprogress/PLAN_LIVING_WISH.md §5.13). `gap` = answer | hands | all, never
  // the question itself. What matters is `plan_answer`: a second person added something.
  /** From the landing page on to the concierge; with something written or not. */
  plan_landing: ['filled'],
  /** One was opened on the site (an agent opens one without a page). */
  plan_start: ['via', 'guest'],
  /** Someone copied or sent the message about one gap, or the whole plan. */
  plan_ask: ['gap', 'how'],
  /** The page was opened; `gap` = through a link to one gap. */
  plan_open: ['gap', 'guest'],
  /** An answer or an offer was sent; `gap: 'list'` = a change to the list itself. */
  plan_answer: ['gap', 'guest'],
  /** Someone wrote in the conversation beside a row. */
  plan_talk: ['guest'],
  /** Someone who pays for it with others signed, left, or was gone on without. */
  plan_pay: ['step'],
  /** The last thing missing was filled in. */
  plan_ready: [],
  /** Left for the worldwide agreement on agreement.1lev1.com; `from` = after_signup. */
  agreement_out: ['from'],
  /**
   * Signed there and came back: the agreement site returns to
   * `/hascama?ref=true`, which hooks.server.js answers with a redirect to
   * /signup, so it is sent from /signup (flash.js). PLAN_CONVERSION_FUNNEL M1.
   */
  agreement_back_signed: [],

  // The signup (docs/inprogress/PLAN_CONVERSION_FUNNEL.md §5.2). /signup is one
  // pageview with two screens, so the second one is an event. The pages after it
  // are pageviews already (/signup/check-email, /confirm-email, /onboard,
  // /onboard/done). `door` = main | concierge | meetings | agent.
  /** The details were filled in and the declaration opened. */
  declaration_view: ['door'],
  /** Pressed "this is my agreement": the declaration confirmed, the account asked for. */
  signup_submit: ['door'],
  /**
   * Something stopped them: a detail, on the first screen (namerequired | emailinvalid |
   * weakpassword) or from the action (those, nametaken | emailtaken | missing |
   * declaration | failed | unknown).
   */
  signup_invalid: ['field'],
  /** The account was created (the action moved on to /signup/check-email). */
  signup_ok: ['door'],
  /** The confirmation link signed them in. Sent from the next page (flash.js). */
  email_confirmed: [],
  /** A member from before the declaration met it; `step` = view | confirm | later. */
  declaration_member: ['step'],

  // The supplier funnel (docs/inprogress/PLAN_SUPPLIER_GROWTH.md SG0). `entry` names
  // the door: `join` = the public /join/supplier, `onboard` = signed in.
  /** Opened a supplier door. */
  supplier_entry: ['entry'],
  /** Asked for a draft of their business; `source` = url | text. */
  business_analyze: ['entry', 'source'],
  /** The draft came back (`ok`), or did not and why (`reason`). */
  business_analyzed: ['entry', 'ok', 'reason', 'products'],
  /** A guest left name + email and was sent on to the studio. */
  supplier_prepared: ['ok'],
  /** The one review screen opened; `mode` = member | studio. */
  blueprint_review: ['mode'],
  /** "Create" on it succeeded. */
  blueprint_created: ['rows'],
  /** The one-tap "send to a WhatsApp group" button; `from` = rikma | … (WhatsAppGroupButton). */
  share_whatsapp: ['from']
});

/** Long enough for an enum, too short for an address or a token. */
const MAX_VALUE_LEN = 32;
/** Lowercase identifiers only: `join`, `infobox`, `email`. No `@`, no spaces. */
const SAFE_STRING = /^[a-z0-9_-]+$/;

/**
 * @param {string} name
 * @param {Record<string, unknown>} [props]
 * @returns {Record<string, string | number | boolean> | null} the props that may leave, or null when the event may not
 */
export function sanitize(name, props = {}) {
  const allowed = EVENTS[name];
  if (!allowed) return null;
  /** @type {Record<string, string | number | boolean>} */
  const out = {};
  for (const key of allowed) {
    const v = props?.[key];
    if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) out[key] = v;
    else if (typeof v === 'string' && v.length <= MAX_VALUE_LEN && SAFE_STRING.test(v)) out[key] = v;
  }
  return out;
}

/**
 * Events fired before the tracker script finished loading. An event sent from
 * `onMount` of a page reached by a full load — `agreement_back_signed`, the
 * return from agreement.1lev1.com — runs before the deferred script has defined
 * `window.umami`, and used to be dropped without a trace. They wait here and
 * go out from the script's `load` handler. Capped: a script that never loads
 * (blocked) must not grow this forever.
 * @type {Array<[string, Record<string, string | number | boolean>]>}
 */
const pending = [];
const MAX_PENDING = 20;

function umamiTracker() {
  const umami = /** @type {any} */ (window).umami;
  return umami && typeof umami.track === 'function' ? umami : null;
}

/** Send what waited for the tracker. Called from the script's `load`. */
export function flushPulse() {
  try {
    const umami = umamiTracker();
    if (!umami) return;
    for (const [name, data] of pending.splice(0)) umami.track(name, data)?.catch?.(() => {});
  } catch {
    // swallowed on purpose: see the header
  }
}

/**
 * @param {keyof typeof EVENTS} name
 * @param {Record<string, unknown>} [props]
 */
export function track(name, props) {
  try {
    const data = sanitize(name, props);
    if (!data) return;
    if (typeof window === 'undefined') return;
    const umami = umamiTracker();
    if (umami) {
      umami.track(name, data)?.catch?.(() => {});
    } else if (document.querySelector('script[data-pulse]') && pending.length < MAX_PENDING) {
      pending.push([name, data]);
    }
  } catch {
    // swallowed on purpose: see the header
  }
}

/** The signed key of a page only its link opens (/plan/…, /preview/rikma/…): whoever has it can open the page. */
const SHARE_KEY = /\/\d{1,12}\.[A-Za-z0-9_-]{43}(?=\/|$)/;

/**
 * Umami's `data-before-send` hook. The script tag already strips the query
 * and the hash; this is the second lock, because `/signup?…&un=` and the
 * agreement link both carry a person's name in the URL. It also drops the
 * referrer's query for the same reason.
 *
 * @param {string} _type
 * @param {{ url?: string, referrer?: string, title?: string }} payload
 */
export function beforeSend(_type, payload) {
  try {
    for (const key of /** @type {const} */ (['url', 'referrer'])) {
      const v = payload?.[key];
      if (typeof v !== 'string') continue;
      const bare = v.replace(/[?#].*$/, '');
      payload[key] = bare.replace(SHARE_KEY, '/:key');
      // Such a page is titled with what someone called their own plan or rikma.
      if (key === 'url' && payload[key] !== bare) payload.title = '';
    }
    return payload;
  } catch {
    return false; // a payload we could not clean is not sent at all
  }
}

/** The `1lev1.com` website in our Umami (pulse.1lev1.com). Not a secret. */
export const PULSE_WEBSITE_ID = '90036726-6c43-46dd-978d-cd2f1122e54e';

/** Global name the script tag points `data-before-send` at. */
export const BEFORE_SEND_GLOBAL = '__pulseBeforeSend';

/**
 * Add the Umami tracker to the page once. A blank website id (dev, preview,
 * a fork) loads nothing, so only production fills the dashboard.
 *
 * @param {{ websiteId?: string, src?: string }} opts
 */
export function loadPulse({ websiteId, src = 'https://pulse.1lev1.com/p.js' }) {
  if (typeof document === 'undefined' || !websiteId) return;
  if (document.querySelector('script[data-pulse]')) return;
  /** @type {any} */ (window)[BEFORE_SEND_GLOBAL] = beforeSend;
  const s = document.createElement('script');
  s.defer = true;
  s.src = src;
  s.dataset.pulse = '';
  s.dataset.websiteId = websiteId;
  s.dataset.domains = '1lev1.com,www.1lev1.com';
  s.dataset.excludeSearch = 'true';
  s.dataset.excludeHash = 'true';
  s.dataset.doNotTrack = 'true';
  s.dataset.beforeSend = BEFORE_SEND_GLOBAL;
  s.addEventListener('load', flushPulse);
  document.head.appendChild(s);
}
