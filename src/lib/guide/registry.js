/**
 * The guide's addresses, in one place.
 *
 * Every chapter of the full guide and every "How do I…?" question has a page
 * of its own (`/guid/<chapter>`, `/guid/how/<question>`), so a search engine
 * can index each one and an AI agent can send a member straight to the part
 * that answers them. The language is not part of the path: like the rest of
 * the site, a page's language variant is `?lang=xx` (hooks.server.js adds the
 * canonical and hreflang table per path, and href.js keeps `?lang=` on links).
 *
 * The pages, the param matchers and the sitemap all read this file, so an
 * address cannot exist in one of them and not the others.
 */

/** Chapters of the full guide (/guid), in reading order. `key` is the i18n key under `guide.*`. */
export const GUIDE_SECTIONS = /** @type {const} */ ([
  { key: 'quickstart', slug: 'quickstart' },
  { key: 'whatsNew', slug: 'whats-new' },
  { key: 'map', slug: 'map' },
  { key: 'objects', slug: 'objects' },
  { key: 'flows', slug: 'flows' },
  { key: 'principles', slug: 'principles' }
]);

/** @param {string | undefined | null} slug */
export const sectionBySlug = (slug) => GUIDE_SECTIONS.find((s) => s.slug === slug) ?? null;

/** @param {string} key */
export const sectionSlug = (key) => GUIDE_SECTIONS.find((s) => s.key === key)?.slug ?? key;

/** Topic groups of the "How do I…?" guide, in display order. */
export const HOWTO_CATS = ['start', 'rikma', 'work', 'money', 'customers', 'agents'];

/**
 * The "How do I…?" questions. Text lives in `howto.topics.<key>`; this says
 * which group a question is in, how many steps it has and where its button
 * goes: `href` for a site-wide page, `tab` for a screen inside the active
 * rikma (`/moach/<id>/<tab>`), `chrome` for the Chrome Web Store listing.
 *
 * @typedef {import('$lib/celim/icons/entityIcons').EntityIconKind} IconKind
 * @typedef {{ key: string, cat: string, icon: IconKind, steps: number,
 *   href?: string, tab?: string, chrome?: boolean }} HowtoTopic
 * @type {HowtoTopic[]}
 */
export const HOWTO_TOPICS = [
  { key: 'signup', cat: 'start', icon: 'signup', steps: 3, href: '/signup' },
  { key: 'profile', cat: 'start', icon: 'profile', steps: 3, href: '/me' },
  { key: 'offerings', cat: 'start', icon: 'offerings', steps: 3, href: '/me/offerings' },
  { key: 'report', cat: 'start', icon: 'inbox', steps: 3, href: '/support' },
  { key: 'openRikma', cat: 'rikma', icon: 'rikma', steps: 4, href: '/me?action=createproject' },
  { key: 'joinRikma', cat: 'rikma', icon: 'members', steps: 3, href: '/project' },
  { key: 'invite', cat: 'rikma', icon: 'add', steps: 3, tab: 'create' },
  { key: 'vote', cat: 'rikma', icon: 'votes', steps: 3, href: '/lev' },
  { key: 'tools', cat: 'rikma', icon: 'settings', steps: 3, tab: 'tools' },
  { key: 'disagree', cat: 'rikma', icon: 'maagad', steps: 3, href: '/consensus' },
  { key: 'createMission', cat: 'rikma', icon: 'mission', steps: 4, tab: 'create' },
  { key: 'takeMission', cat: 'work', icon: 'mission', steps: 3, href: '/availableMission' },
  { key: 'timer', cat: 'work', icon: 'timer', steps: 3, href: '/timers' },
  { key: 'chromeTimer', cat: 'work', icon: 'timer', steps: 3, chrome: true },
  { key: 'finish', cat: 'work', icon: 'done', steps: 3, tab: 'progress' },
  { key: 'shifts', cat: 'work', icon: 'calendar', steps: 3, href: '/me/calendar?show=shifts' },
  { key: 'reportSale', cat: 'money', icon: 'money', steps: 3, tab: 'sales/new' },
  { key: 'createProduct', cat: 'money', icon: 'product', steps: 3, tab: 'sales/manage/products' },
  { key: 'split', cat: 'money', icon: 'split', steps: 3, tab: 'split' },
  { key: 'shop', cat: 'money', icon: 'store', steps: 4, tab: 'sales/manage/connect' },
  { key: 'promotion', cat: 'money', icon: 'star', steps: 3, tab: 'sales/manage/promotions' },
  { key: 'wish', cat: 'customers', icon: 'wish', steps: 3, href: '/wish/new' },
  { key: 'leads', cat: 'customers', icon: 'inbox', steps: 3, tab: 'sales/manage/pipeline' },
  { key: 'prospects', cat: 'customers', icon: 'target', steps: 4, tab: 'prospects' },
  { key: 'event', cat: 'customers', icon: 'video', steps: 3, tab: 'events' },
  { key: 'supplier', cat: 'customers', icon: 'service', steps: 3, href: '/join/supplier' },
  { key: 'connectAgent', cat: 'agents', icon: 'ai', steps: 3, href: '/mcp' },
  { key: 'aiKey', cat: 'agents', icon: 'key', steps: 3, href: '/me/settings/ai' },
  { key: 'opportunities', cat: 'agents', icon: 'opportunity', steps: 3, href: '/hub/opportunities' },
  { key: 'desktop', cat: 'agents', icon: 'devices', steps: 3, href: '/download' }
];

/** `openRikma` → `open-rikma`: the question's own address under /guid/how. */
export const topicSlug = (/** @type {string} */ key) =>
  key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** @param {string | undefined | null} slug */
export const topicBySlug = (slug) => HOWTO_TOPICS.find((tp) => topicSlug(tp.key) === slug) ?? null;

/** Every page the guide adds to the sitemap, chapters first. */
export const GUIDE_PATHS = [
  ...GUIDE_SECTIONS.map((s) => `/guid/${s.slug}`),
  ...HOWTO_TOPICS.map((tp) => `/guid/how/${topicSlug(tp.key)}`)
];
