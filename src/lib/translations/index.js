import i18n from 'sveltekit-i18n';
import { derived } from 'svelte/store';
import { NATIVE_NAMES as lang, isLocale, DEFAULT_LOCALE } from '../i18n/locales.js';
import { LOCALES, ROUTED } from './routes.js';
import { dirOf } from './dir.js';
import { customModifiers } from './modifiers.js';

/**
 * The loader table is *generated*, not hand-written.
 *
 * It used to be ~1200 lines of one hand-written block per (locale, namespace)
 * pair. That drifted: `me.json` had no loader at all (so every `$t('me.…')`
 * rendered empty), and several namespaces were route-gated to routes that no
 * longer matched where their components are actually mounted — `deals` was
 * gated to `/deals` but `lev/cards/dowegeot.svelte` uses it on `/lev`.
 *
 * Here every locale gets the same namespace list and the same route gate, so a
 * new JSON file is picked up automatically and a route gate can only be wrong
 * in all locales at once. `npm run check:i18n` verifies the gates against the
 * component import graph.
 */

export { LOCALES };

// Every ./<locale>/<namespace>.json — but `server`: those words are looked up on the
// server only ($lib/server/notices/translate.ts), and SvelteKit refuses a file
// named `server.*` in code the browser loads.
const modules = /** @type {Record<string, () => Promise<{ default: Record<string, any> }>>} */ (
    /** @type {unknown} */ (import.meta.glob(['./*/*.json', '!./*/server.json']))
);

const NAMESPACES = [
    ...new Set(Object.keys(modules).map((p) => p.split('/')[2].replace(/\.json$/, '')))
].sort();

const loaders = [];
for (const locale of LOCALES) {
    for (const key of NAMESPACES) {
        const routes = ROUTED[key];
        loaders.push({
            locale,
            key,
            ...(routes ? { routes } : {}),
            loader: async () => (await modules[`./${locale}/${key}.json`]()).default
        });
    }
}

export const config = {
    translations: Object.fromEntries(LOCALES.map((l) => [l, { lang }])),
    loaders,
    // `{{count:plural; one:…; few:…; other:…;}}` — see ./modifiers.js. The
    // server translator registers the same set, so both render alike.
    parserOptions: { customModifiers }
};

// The parser's default payload type only permits a `default` key, so any named
// interpolation — `$t('lev.cards.didiget.waitingConfirmation', { name })` —
// would be a type error. Widen the payload once, here, instead of casting at
// every call site.
/** @type {import('sveltekit-i18n').default<[payload?: Record<string, any>, props?: Record<string, any>], Record<string, any>>} */
const instance = new i18n(config);

export const { t, loading, locales, locale, loadTranslations } = instance;

/**
 * A `t` for server code that answers in a given language — an endpoint, a job.
 *
 * `t` / `locale` above are ONE instance shared by every request the server
 * handles at once, and `locale.set()` switches it only when a load resolves,
 * for whichever request started it. So `await loadTranslations(lang)` followed,
 * after any other await, by `t.get(…)` can answer in another caller's language.
 * The function returned here puts its language back on the instance in the
 * same synchronous step as the lookup, so nothing can come between the two.
 * (A page render does the same once, in the root layout - PLAN_MULTILINGUAL_SEO §7.)
 *
 * @param {string | null | undefined} lang
 * @returns {Promise<(key: string, vars?: Record<string, any>) => string>}
 */
export async function translatorFor(lang) {
    const l = isLocale(lang) ? lang : DEFAULT_LOCALE;
    await loadTranslations(l);
    return (key, vars) => {
        locale.forceSet(l);
        return t.get(key, vars);
    };
}

export const isRtl = derived(locale, ($locale) => dirOf($locale) === 'rtl');

loading.subscribe(($loading) => $loading && console.log('Loading translations...'));
