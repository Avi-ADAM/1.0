/**
 * What the installed app (PWA) shows outside its own window: the jump-list
 * shortcuts and the screenshots of the install dialog.
 *
 * This is the only file to edit when a screen moves or a shortcut changes.
 * The manifest is built from it (`$lib/server/pwa/manifest.ts`), the pictures
 * are taken from it (`npm run pwa:shots`), and `manifest.test.ts` fails when a
 * shortcut names a page that does not exist or a picture is missing or has
 * another size than the one declared here. Guide: docs/HOWTO_PWA_MANIFEST.md.
 *
 * Plain JS with no imports, so the node script and the Vite build read the
 * same file.
 */

/**
 * @typedef {object} Shortcut
 * @property {string} key    Names its icon (`static/pwa/shortcuts/<key>-<size>.png`, drawn by the same script) and its text, `pwa.shortcuts.<key>`.
 * @property {string} path   The page it opens.
 * @property {string} label  Key in `common.json` — the word the site's own menu uses, so the two cannot drift.
 * @property {string} icon   Lucide icon the picture is drawn from.
 */

/**
 * Most useful first: Android shows only the first three or four.
 * @type {Shortcut[]}
 */
export const SHORTCUTS = [
  { key: 'lev', path: '/lev', label: 'nav.lev', icon: 'heart' },
  { key: 'moach', path: '/moach', label: 'nav.moach', icon: 'boxes' },
  { key: 'wish', path: '/wish/new', label: 'footer.newWish', icon: 'sparkles' },
  { key: 'timers', path: '/timers', label: 'footer.timers', icon: 'timer' },
  { key: 'calendar', path: '/me/calendar', label: 'footer.calendar', icon: 'calendar-days' },
  { key: 'hub', path: '/hub', label: 'nav.hub', icon: 'compass' },
  { key: 'profile', path: '/me', label: 'footer.profile', icon: 'user' }
];

export const SHORTCUT_ICON_SIZES = [96, 192];

/** @typedef {'narrow' | 'wide'} FormFactor */

/**
 * Viewport and pixel density per form factor. Chrome refuses a picture whose
 * long side is over 2.3 times the short one, and wants every picture of one
 * form factor in the same ratio.
 * @type {Record<FormFactor, { width: number, height: number, scale: number }>}
 */
export const SHOT_VIEWPORT = {
  narrow: { width: 412, height: 892, scale: 2 },
  wide: { width: 1280, height: 720, scale: 1.5 }
};

/** @param {FormFactor} form */
export const shotSize = (form) => ({
  width: Math.round(SHOT_VIEWPORT[form].width * SHOT_VIEWPORT[form].scale),
  height: Math.round(SHOT_VIEWPORT[form].height * SHOT_VIEWPORT[form].scale)
});

/**
 * Languages with their own pictures. The others show the English ones.
 */
export const SHOT_LOCALES = ['he', 'en'];

/** @param {string} lang */
export const shotLocale = (lang) => (SHOT_LOCALES.includes(lang) ? lang : 'en');

/**
 * The rikma the pictures are taken in: "the neighborhood bakery", built for the
 * tutorials by `video-tutorials/flows/rikma-tour.json`. Its two members are the
 * test accounts `sup1` and `sup2`: never photograph a real member's screens.
 */
export const DEMO_RIKMA = 101;

/**
 * @typedef {object} Screen
 * @property {string} key      File name and text key, `pwa.screenshots.<key>`.
 * @property {string} path     The page to photograph.
 * @property {string} session  Who is signed in — a name in `video-tutorials/sessions.json`.
 * @property {string} [ready]  Selector that is on the page only once its content has arrived.
 * @property {string} [phoneTop]  On a phone, scroll until this is at the top: the page's heading alone would fill the picture.
 * @property {string} [leaveOut]  Selector of what the picture leaves out.
 * @property {string} [oneOfEach]  Titles of cards: of those that start with the same word, only the first card stays.
 */

/**
 * The install dialog shows them in this order: Android the first five, Chrome
 * on a computer the first eight. The four public pages show what members
 * published for everyone.
 * @type {Screen[]}
 */
export const SCREENS = [
  { key: 'lev', path: '/lev', session: 'sup1', ready: '.coin .inner' },
  { key: 'missions', path: '/availableMission', session: 'guest', phoneTop: 'input[type="search"]' },
  // The Sea of Galilee, where the items that have a place are. With no centre
  // in the address the map opens on the area the request came from.
  { key: 'map', path: '/demand?c=32.8000,35.5500,11.3', session: 'guest', ready: '.maplibregl-canvas' },
  { key: 'rikmas', path: '/project', session: 'guest', phoneTop: 'input[type="search"]' },
  { key: 'products', path: '/gift', session: 'guest', phoneTop: 'input[type="search"]', leaveOut: '.card:not(:has(img))', oneOfEach: '.card h2' },
  { key: 'rikma', path: `/moach/${DEMO_RIKMA}/main`, session: 'sup1' },
  { key: 'split', path: `/moach/${DEMO_RIKMA}/split`, session: 'sup2' },
  { key: 'wish', path: '/wish/new', session: 'guest' }
];

/** Every picture the manifest names: each screen, for a phone and for a computer. */
export const SCREENSHOTS = /** @type {FormFactor[]} */ (['narrow', 'wide']).flatMap((form) =>
  SCREENS.map((screen) => ({ ...screen, form }))
);

/** @param {string} lang @param {FormFactor} form @param {string} key */
export const shotPath = (lang, form, key) => `/pwa/screenshots/${shotLocale(lang)}/${form}-${key}.jpg`;

/** @param {string} key @param {number} size */
export const shortcutIconPath = (key, size) => `/pwa/shortcuts/${key}-${size}.png`;
