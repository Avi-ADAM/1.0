import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Every environment variable the app reads through `$env/dynamic/*`.
 *
 * SvelteKit 3 hands over only what is declared here. An undeclared name is not an
 * error: it reads `undefined` on a server whose .env does hold it, so a feature goes
 * quiet or a mail never leaves. `$lib/server/envDeclared.test.ts` compares this list
 * with the names the code really reads and fails on a missing one.
 *
 * Everything is optional (`schema` returns what it got): each reader already decides
 * what a missing value means, and a kit-level "required" would stop the whole server
 * from starting over one feature. Nothing is `static`: a value baked at build time is
 * the build machine's, not the server's (see noStaticPrivateEnv.test.ts).
 *
 * Not here: `VITE_*` read as `import.meta.env`, and `process.env` readers.
 */
const PRIVATE = [
  // Backend and its admin token
  'ADMINMONTHER', 'JWT_SECRET', 'SSR_API_BASE', 'STRAPI_API_NEW', 'STRAPI_GATE_KEY',
  'STRAPI_URL', 'VITE_URL',
  // Our own data engine beside Strapi (PLAN_OWN_DATA_LAYER)
  'AUTH_ENGINE', 'DATA_DB_URL', 'DATA_ENGINE', 'DATA_WRITES', 'DATA_WRITE_URL', 'DEVICE_DB',
  // Guards on who may ask for what
  'API_KEY_NONCE', 'AUTHZ_MODE', 'CORS_ALLOWED_ORIGINS', 'CRON_SECRET', 'DEVICE_CERT_ENFORCE',
  'RECOVERY_ENFORCE', 'SEND_GUARD_MODE',
  // Sister sites and sockets
  'CONSENSUS_PROXY_SECRET', 'CONSENSUS_PUBLIC_TOKEN', 'IVORY_TOWER_URL', 'MEETINGS_PROXY_SECRET',
  'MEETINGS_URL', 'REND_URL', 'SOCKET_BROADCAST_SECRET', 'SOCKET_SERVER_URL', 'TOWER_DATABASE_URL',
  // Sign-in, OAuth and connected agents
  'GOOGLE_CONNECTED_APPS_TOKENS', 'GOOGLE_LOGIN_CLIENT_ID', 'GOOGLE_LOGIN_CLIENT_SECRET',
  'GUEST_INVITE_SECRET', 'MCP_APPLY_ENABLED', 'MCP_OAUTH_ENABLED', 'MCP_OAUTH_REDIRECT_HOSTS',
  'MCP_PUBLIC_MODE', 'OAUTH_AUTHORIZATION_SERVER', 'OAUTH_CLIENT_META_MUSE_SECRET', 'OAUTH_SECRET',
  'WEBMCP',
  // GitHub App
  'GITHUB_APP_CLIENT_ID', 'GITHUB_APP_CLIENT_SECRET', 'GITHUB_APP_ID', 'GITHUB_APP_PRIVATE_KEY',
  'GITHUB_APP_SLUG', 'GITHUB_WEBHOOK_SECRET',
  // Models and what may be asked of them
  'ASSISTANT_MCP_ENABLED', 'CHAT_VIA_ENABLED', 'DISCOVERY_DRAFTS', 'GEMINI_API_KEY', 'GOOGLE_API',
  'GOOGLE_GENERATIVE_AI_API_KEY', 'GROQ_API_KEY', 'OPPORTUNITY_REASONS', 'PINECONE',
  'PINECONE_INDEX', 'PROMPT_GUARD', 'YOUTUBE_API_KEY',
  // Concierge
  'CONCIERGE_EXTERNAL', 'CONCIERGE_EXTERNAL_BLOCKLIST', 'CONCIERGE_EXTERNAL_DAILY_GLOBAL',
  'CONCIERGE_EXTERNAL_DAILY_USER', 'CONCIERGE_EXTERNAL_GEMINI_MODEL', 'CONCIERGE_EXTERNAL_MAX_NEEDS',
  'CONCIERGE_EXTERNAL_PROVIDER', 'CONCIERGE_EXTERNAL_TTL_H', 'CONCIERGE_MCP_WRITE', 'WISH_CLOCK',
  // Translation of members' text
  'TRANSLATE_BATCH', 'TRANSLATE_FALLBACK_MODELS', 'TRANSLATE_MODEL', 'TRANSLATE_ONDEMAND_SHARE',
  'TRANSLATE_RPD', 'TRANSLATE_RPM', 'TRANSLATE_STATE_DIR', 'TRANSLATE_SURFACES',
  'TRANSLATE_WARM_MAX_ITEMS', 'TRANSLATE_WARM_RPM_ANON', 'TRANSLATE_WARM_RPM_USER', 'TRANSLATE_WRITE',
  // Mail, Telegram and push (`URL` and the two keys are web-push's VAPID trio)
  // MAIL_QUEUE=off: mail leaves on the spot, without the site's one slow line ($lib/server/mailQueue)
  // MAIL_OWN=notices|all: our own mail server sends (docs/inprogress/PLAN_OWN_MAIL.md); unset, Zoho does.
  // MAIL_HOOK_KEY signs what that server tells /api/mail/bounce
  'EXHIBIT_MAILS_ENABLED', 'MAIL_HOOK_KEY', 'MAIL_OWN', 'MAIL_OWN_PASS', 'MAIL_QUEUE', 'NEW_TELEGRAM', 'ORDER_MAILS_ENABLED', 'SIGNUP_NUDGE_SEND',
  'TELEGRAM_BOT_TOKEN_NEW', 'TELEGRAM_WEBHOOK_SECRET', 'URL', 'ZOHO', 'privateKey', 'publicKey',
  // The rikma's shared space: sync, relay, calls, files
  'CF_TURN_API_TOKEN', 'CF_TURN_KEY_ID', 'CONSENT_MIRROR', 'CONSENT_TELEMETRY_FILE', 'P2P_ICE_SERVERS',
  'P2P_TELEMETRY_FILE', 'P2P_TICKET_SECRET', 'R2_ACCESS_KEY_ID', 'R2_ACCOUNT_ID', 'R2_BUCKET',
  'R2_SECRET_ACCESS_KEY', 'RELAY_HOST', 'RELAY_STATE_DIR', 'RIKMA_BUNDLE_SIGNING_KEY',
  'S3_ACCESS_KEY_ID', 'S3_BUCKET', 'S3_ENDPOINT', 'S3_REGION', 'S3_SECRET_ACCESS_KEY', 'SPACE_DOCS_DIR',
  'SPACE_DOCS_MAX_MB', 'SPACE_SYNC', 'VAULT_ENABLED',
  // Growth, demo, exhibit and the site's own rikma
  'DEMO_CENTRAL_PROJECT_ID', 'DEMO_HOST_USER_ID', 'DEMO_MEETING_TTL_DAYS', 'EXHIBIT_KEY',
  'EXHIBIT_LABEL', 'GROWTH_OPERATOR_IDS', 'GROWTH_PROJECT_ID', 'GROWTH_STATE_DIR', 'GROWTH_STORE',
  'PLUGIN_CATALOG_RIKMA', 'SITE_REPORT_ASSIGNEE_ID', 'SITE_REPORT_MISSION_ID', 'SITE_REPORT_PROJECT_ID',
  'SITE_REPORT_ROLE_ID', 'SITE_REPORT_TASK_CREATOR_ID',
  // The log store that error reports are read beside
  'AXIOM_DATASET', 'AXIOM_QUERY_TOKEN', 'AXIOM_QUERY_URL',
  // The Amana's shared base (PLAN_AMANA_BASE): open unless AMANA_BASE=off; without the key there is no AI in it
  'AMANA_AI_DAILY', 'AMANA_AI_KEY', 'AMANA_AI_MODEL', 'AMANA_BASE', 'AMANA_SECRET',
  // The AI's first look at reported content (PLAN_REPORTS §11): none without the key, which must be of a paid project
  'REPORT_AI_DAILY', 'REPORT_AI_KEY', 'REPORT_AI_MODEL',
  // PUBLISH_SCAN=off: what is published is not checked, only what is reported (PLAN_PUBLISH_SCAN)
  // PUBLISH_SCAN_PAST=on: what was published before the check existed is read too, once (§7 there)
  'PUBLISH_SCAN', 'PUBLISH_SCAN_PAST',
  // FORGOTTEN_TIMERS=off: a timer left running is neither asked about nor stopped ($lib/timers/forgotten)
  'FORGOTTEN_TIMERS',
  // Feature switches and downloads
  'ANDROID_DOWNLOAD_URL', 'CONTENT_REPORTS', 'COVER_FIRST', 'DESKTOP_RELEASE_MANIFEST_URL', 'GROUP_BUYERS', 'MISSION_HEADCOUNT', 'RESOURCE_BOOKINGS',
  'SHIFTS', 'WORLDWIDE_AGREEMENT',
  // TWO_SIDES=off: the previous bottom bar instead of the menu of two sides (docs/inprogress/PLAN_TWO_SIDES.md)
  'TWO_SIDES'
] as const;

/** Sent to the browser. */
const PUBLIC = ['PUBLIC_PRICING_TRACKS', 'PUBLIC_UMAMI_WEBSITE_ID'] as const;

const asIs = (value: string | undefined): string | undefined => value;

function declare<const N extends string, const P extends boolean>(names: readonly N[], isPublic: P) {
  return Object.fromEntries(names.map((n) => [n, { public: isPublic, schema: asIs }])) as unknown as Record<
    N,
    { public: P; schema: typeof asIs }
  >;
}

export const variables = defineEnvVars({ ...declare(PRIVATE, false), ...declare(PUBLIC, true) });
