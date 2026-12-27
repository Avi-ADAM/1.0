/**
 * Whose data each table holds — the decision every later step leans on: what a
 * rikma's log covers, what may sit on a member's device, and what never leaves
 * the server (docs/inprogress/PLAN_OWN_DATA_LAYER.md §4).
 *
 *  - `rikma`    belongs to one rikma; its members share it. The candidate for the
 *               signed log and for a local copy on a member's device.
 *  - `between`  an agreement whose sides are not one rikma: a wish and those who
 *               answer it, an order, a discussion. Syncs to its own parties.
 *  - `personal` one member's own; syncs to their devices only.
 *  - `shared`   the platform's public vocabulary; the same for everyone.
 *  - `server`   never leaves the server: accounts, keys, queues, logs, caches.
 *
 * The class is of the table, not of each row: `forum`, `message`, `vote`,
 * `timegrama`, `nego` and `partof` also hold rows of a deal or a wish, and only
 * the row's own links say which. `translate` and `tikunolam` read like vocabulary
 * but carry the email of whoever signed, so they stay on the server.
 *
 * A new table must be added here, or `dataLayer.test.ts` fails.
 */
export type DataClass = 'rikma' | 'between' | 'personal' | 'shared' | 'server';

const TABLES: Record<DataClass, string> = {
  rikma: `
    act actt ask askm bakasha decision event-registration finiapruval finnished-mission
    forum fulfillment-step haamada haamadapruv haluka hatzaa hazbaah lead lead-activity
    maap mashabetahalich matanot matanot-recipe-mission matanot-recipe-resource matanotpend
    mesimabetahalich message monter nego nego-mash negopendmission open-mashaabim open-mission
    partof pendm pgisha pgishauser pgishauserpend plugin-install plugin-record pmash price-point
    product-option product-variant project project-plan-board project-plan-item project-repo promotion
    rikma-event rikma-stake rikmash roster-period sale seeder shift shift-assignment shift-availability
    shift-plan site-share-contribution space-doc stipend-payment stipend-pledge stipend-program
    timegrama timer tosplit vote zohar`,
  between: `
    argument askwant clause deal issue maagad maagad-member maagad-offer negotiation order order-line
    outreach pledge position ratson ratson-proposal ratson-share resource-booking sheirut
    sheirut-fulfillment sheirutnego sheirutpend want`,
  personal: `
    assistant-session discovery-pref forum-last-seen machshir mission-offer notice-dismissal notice-pref
    opportunity provider-profile sp welcom-top`,
  shared: `
    category convention-text cuntry dea deffinition filtertag fx-rate mashaabim matbea mission mode plugin
    richtext sidur skill solution tafkidim vallue whatandwhy work-way yat`,
  server: `
    amana-intention amana-version amana-text amana-proposal amana-saying amana-signature amana-answer
    ai-key api-key chezin consent-event content-report demo-request growth-prospect match-suggestion ratson-match-job
    sealed-envelope site-report text-translation tikunolam translate user-key
    plugin::users-permissions.user plugin::users-permissions.role plugin::upload.file`
};

/** By model uid. */
export const CLASS_OF = new Map<string, DataClass>(
  (Object.entries(TABLES) as [DataClass, string][]).flatMap(([cls, names]) =>
    names.trim().split(/\s+/).map((n) => [n.includes('::') ? n : `api::${n}.${n}`, cls] as const)
  )
);
