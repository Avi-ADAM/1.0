/**
 * Which translation namespaces are route-gated, and to which routes.
 *
 * Kept in a Vite-free module so `scripts/check-i18n-routes.mjs` can import the
 * real gates under plain node instead of re-parsing `index.js`. A gate that
 * does not cover a route where the namespace is actually used makes every key
 * in it render as an **empty string** on that page — silently, in every
 * language. That is what happened to `me` (no loader at all) and to `deals`
 * (gated to `/deals`, but `lev/cards/dowegeot.svelte` uses it on `/lev`).
 */

import { CODES } from '../i18n/locales.js';

/** Every rendered locale — derived from the registry, `$lib/i18n/locales.js`. */
export const LOCALES = /** @type {string[]} */ ([...CODES]);

/** Matches `/foo` and the locale-prefixed `/he/foo`, `/es/foo`, … */
const at = (...paths) =>
    paths.map((p) =>
        p instanceof RegExp ? p : new RegExp(`^(?:/${LOCALES.join('|/')})?${p}`)
    );

/**
 * Namespaces fetched only on the routes that use them. Anything not listed
 * here is loaded globally on every page.
 *
 * Run `npm run check:i18n` after moving a component between routes.
 *
 * @type {Record<string, RegExp[]>}
 */
export const ROUTED = {
    // What an action answers the person who ran it. No page can read it (index.js leaves
    // it out), so it is gated to nowhere: a `$t('server.…')` in a component fails check:i18n.
    server: [],
    // The installed app's shortcuts and screenshot captions. Read on the server only
    // ($lib/server/pwa/manifest.ts); gated to the manifest so no page downloads it.
    pwa: at('/manifest-'),
    // The plugin store; the card a member votes on adding a plugin with (ProposedChanges),
    // in the heart and on every rikma page; and signing in to a connected site.
    store: at('/plugins', '/site-login', '/lev', /\/moach\/[^/]+/),
    // The promo tracker (a store plugin, docs/HOWTO_ADD_PLUGIN.md).
    promo: at(/\/moach\/[^/]+\/promo/),
    // The public about page (PLAN_EN_READINESS stage 5.1):
    // its own namespace, routed to that page alone.
    about: at('/about'),
    // The reports' page, for whoever handles them (PLAN_REPORTS §6.3).
    reportDesk: at('/reports'),
    // A report about someone's own words, and their answer to it (PLAN_REPORTS §6.2).
    contentNote: at('/content-notes'),
    onboard: at('/onboard'),
    // "Supplier in a minute" (docs/inprogress/PLAN_SUPPLIER_GROWTH.md SG1): the guest door.
    supplierJoin: at('/join'),
    // The picture upload link an agent hands out (MCP createUploadSession).
    upload: at('/upload'),
    // The story of a mission inside its conversation (PLAN_RIKMA_TIMELINE_CHAT).
    timeline: at('/forum'),
    tasks: at('/myacts', /\/moach\/[^/]+\/acts/),
    // /concierge: the deal's stage strip (DealStages) heads the wish page too.
    deals: at('/deals', '/lev', '/concierge'),
    negotiation: at('/negotiation'),
    guide: at('/guid'),
    // The short, searchable "How do I...?" guide that sits beside the full guide.
    howto: at('/guid/how'),
    faq: at('/faq'),
    // The personal declaration: the signup, and the page that shows a member a new wording.
    declaration: at('/signup', '/declaration'),
    me: at('/me'),
    // A member's own AI key for the chat (/me/settings/ai, and its row on /me/settings).
    aiKey: at('/me'),
    demand: at('/demand', '/lev', '/maagad', /\/moach\/[^/]+\/demand/),
    discover: at('/demand', '/project', '/r/', '/gift', '/availableMission', '/availiableResorce'),
    // /deals/offers: the offer's terms are edited with the wish's own editor (WishTermsEditor).
    concierge: at('/concierge', '/wish', '/deals/offers'),
    // A living wish, "what it takes" (PLAN_LIVING_WISH): the shared page and the page that opens one.
    // The board is also part of the wish's own page (/concierge/[id]).
    wishPlan: at('/plan', '/concierge'),
    // Direct offers (PLAN_DIRECT_OFFER): the provider's pages under /deals, the link's own
    // page, and the wish page's "an offer from …" line.
    directOffer: at('/deals', '/offer', '/concierge'),
    // Smart notices (docs/inprogress/PLAN_SMART_NOTICES.md): the bells of the concierge
    // and deals first, then the hub and the heart. Their figures render through
    // `lev.list.fact.*`, which loads everywhere.
    notices: at('/concierge', '/wish', '/deals', '/hub', '/lev'),
    // The concierge landing page for customers, plus the short registration
    // track it opens: the agreement's "one step only" ribbon and the signup
    // and check-email screens' three-step wording (see regIntent.js).
    madeForYou: at('/made-for-you', '/signup'),
    // The two pages about people's own AI agents (PLAN_CONCIERGE_AGENT_DISCOVERY A8).
    // /made-for-you and /mcp link to them in their own words.
    agentPages: at('/ask-your-agent', '/get-found-by-ai', '/made-for-you', '/mcp'),
    // The seller's screens (PLAN_SHOP_CUSTOMER_EXPERIENCE §7.3, UX_COPY_SHOP_SALES):
    // the sales page's orders banner and everything under sales/manage.
    shop: at(/\/moach\/[^/]+\/sales/),
    // The seller's product editor (sales/manage/products/[productId]) and the
    // "full edit" link on the products tab.
    shopEditor: at(/\/moach\/[^/]+\/sales/),
    // The product composer's recipe pickers and their detail dialogs, and the
    // public "what the product is made of" view (MatanotPublicView) — on a
    // product request under /deals, on the public product page under /gift,
    // and in the heart's product-request card under /lev.
    products: at('/lev', '/gift', '/deals', /\/moach\/[^/]+/),
    // The public "how to build a shop with 1💗1" landing page (/shop).
    shopPage: at('/shop'),
    offerings: at('/me', '/onboard', '/gift', '/user', '/deals/sales-center', /\/moach\/[^/]+\/sales/),
    consensus: at('/consensus'),
    uses: at('/uses'),
    // The "instead of a boss" track page. Its own copy only - the teaser that
    // points at it from the homepage lives in `home`, which loads everywhere.
    noboss: at('/no-boss'),
    // "How it all connects": the animated map of a rikma's objects (/structure).
    structure: at('/structure'),
    // The "I already have a partnership" track. The hook and the calculator
    // stay on the homepage in `home`; only the depth behind them is gated.
    partnership: at('/partnership'),
    // The "I have a vision and need partners" track - one step before
    // /partnership: how a founder's dream becomes a working rikma.
    vision: at('/vision'),
    // The fair kiosk (docs/inprogress/PLAN_EXHIBITION_MODE.md), and the rikma preview
    // its QR opens on the visitor's phone (the "take it home" banner), and the
    // same story as a public page for the site's visitors (/play).
    exhibit: at('/exhibit', '/preview/rikma', '/play'),
    // The "looking for a venture to join" track. The homepage's discovery
    // strip keeps its own copy in `home`; this is the page behind it.
    join: at('/join'),
    // The track for readers the ordinary job market keeps turning down. The
    // homepage door and banner keep their copy in `home`, which loads
    // everywhere; only the page's own copy is gated.
    flexible: at('/flexible-work'),
    // The freelancer track: from chasing the next client to income that
    // accumulates across partnerships. Its homepage door keeps its copy in
    // `home`; the curves graph it embeds reads `home.curves`, also global.
    freelance: at('/freelance'),
    // The page behind the product - why consent is re-checked at every step.
    // One route, one namespace; the homepage teaser for it lives in `home`.
    why: at('/why'),
    // The long-form article "The deal that broke" - one route, one namespace.
    brokenDeal: at('/broken-deal'),
    // The article "If you see a job, it's yours" - one route, one namespace.
    // Its homepage band keeps its own copy in `home`.
    itsYours: at('/its-yours'),
    // Search-led guides on splitting profit between partners - one route, one
    // namespace each. They lead to the calculator at /partnership.
    splitProfits: at('/split-profits'),
    partnerNotContributing: at('/partner-not-contributing'),
    // The manifesto on how a rikma splits money - one route, one namespace.
    // Not in the menu or footer; the consent-engine page links to it once.
    manifesto: at('/manifesto'),
    // The privacy policy - one route, one namespace. The menu link's label
    // lives in `common` so it renders everywhere.
    privacy: at('/privacy'),
    // The terms of service - one route, one namespace. The menu link's label
    // lives in `common`, like privacy's.
    terms: at('/terms'),
    // The support page - one route, one namespace. Its menu label lives in
    // `common`, like privacy's.
    support: at('/support'),
    // The app download page and its stable /download/<platform> links.
    download: at('/download'),
    planning: at(/\/moach\/[^/]+\/create/),
    // The rikma-import review screen (PLAN_AI_SIGNUP_CONCIERGE §4.5): a new
    // rikma at /moach/import/…, an existing one at /moach/<id>/import/….
    // /assistant/receive: a rikma another member prepared for you (§5.7).
    rikmaImport: at(/\/moach\/(?:[^/]+\/)?import\//, '/preview/rikma', '/assistant/receive'),
    // The profile / wish list panel (PLAN_AI_SIGNUP_CONCIERGE §6, §7).
    assistant: at('/onboard/assistant', '/concierge'),
    // Lev Growth Agent (docs/inprogress/PLAN_GROWTH_AGENT.md) — the platform team's
    // business-acquisition screens. One route tree, one namespace.
    // Also a rikma's own list of possible customers (PLAN_GROWTH_AGENT §13).
    growth: at('/growth', /\/moach\/[^/]+\/prospects/),
    // The rikma's API page — one route, one namespace, nowhere else.
    rikmaApi: at(/\/moach\/[^/]+\/api/),
    // The rikma's code tab, plus the GitHub account card on the settings page.
    rikmaCode: at(/\/moach\/[^/]+\/code/, '/me'),
    // The rikma's shared library — one route, one namespace, nowhere else.
    rikmaDocs: at(/\/moach\/[^/]+\/docs/),
    // The links a rikma names itself: its header and forms under /moach, its public page.
    rikmaLinks: at(/\/moach\/[^/]+/, '/project', '/r/'),
    // The rikma's context tab — playbooks, what an agent sees, connecting one (PLAN_AGENT_WORK AW2).
    rikmaContext: at(/\/moach\/[^/]+\/context/),
    // The "connect your AI agent" guide, plus the banner that points at it from
    // the settings page — both live under /me, so one gate covers them.
    // Plus its public copy at /mcp — the connector's documentation URL.
    mcp: at('/me', '/mcp'),
    // T9 social recovery: its part of /me/settings/security, the row that leads
    // there from the settings page, and the banner on onboarding's last step.
    recovery: at('/me', '/onboard'),
    // /me/settings/security — T7 pairing, revocation, chain reset.
    devices: at('/me/settings/security'),
    // Archive/edit proposals surface as lev cards and on the rikma's object pages.
    archive: at('/lev', /\/moach\/[^/]+/),
    // A rikma's address & public look (PLAN_RIKMA_SUBDOMAINS): its public page at
    // /project/<id> and /r/<slug>, the editor under /moach, and the heart's
    // address/look decision cards.
    rikmaLook: at('/lev', /\/moach\/[^/]+/, '/project', '/r/'),
    // Rikma events (docs/done/PLAN_EVENTS_WEBINARS.md): the landing page under
    // /r/<rikma>/e/<event>, the registrant's own /e/<token> page, and the
    // rikma's events tab and editor under /moach.
    events: at('/r/', '/e/', /\/moach\/[^/]+\/events/),
    // Shifts (docs/inprogress/PLAN_SHIFTS.md): the rikma's shifts tab and plan form under
    // /moach, the member's own shifts under /me, the heart's shift cards, and
    // the shift commitment a candidate states on a public mission page. The
    // last two carry the mission form in spec/publish mode, where the plan
    // editor stays hidden — the gate still has to match the import graph.
    shifts: at('/lev', /\/moach\/[^/]+/, '/me', '/availableMission', '/concierge', '/onboard'),
    // The resource booking calendar: the holder's own page under /me, the
    // rikma's copy under /moach, the date-overlap line on lev's resource
    // suggestion cards — and the onboarding resources step, which reads the
    // same occupancy so a member does not offer a week that is already taken.
    resources: at('/me', /\/moach\/[^/]+/, '/lev', '/onboard'),
    // Subsistence stipends: the heart's proposal/pay/confirm cards, the rikma's
    // own stipend tab — and the public support page, where a supporter can say
    // "I'll fund this mission" and the donation dialog names the stipend.
    // The last three carry the mission-creation form, which imports the stipend
    // section — it stays hidden there (no rikma to fund from), but the gate has
    // to match the import graph or the checker cannot tell the difference.
    stipend: at(
        '/lev',
        /\/moach\/[^/]+/,
        /\/project\/[^/]+/,
        '/concierge',
        '/me',
        '/onboard',
        // The public offer page for a single open mission, where the stipend
        // block states the split and the partnership disclaimer.
        '/availableMission'
    ),
    // Rikma as a partner in another rikma (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md):
    // the moach partnerships tab and its nav link.
    stake: at(/\/moach\/[^/]+/)
};
