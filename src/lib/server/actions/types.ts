/**
 * Core type definitions for the Unified Action System
 * 
 * This file contains all TypeScript interfaces and types used throughout
 * the action system, including configuration, validation, authorization,
 * and notification types.
 */

import type { IntentSource } from '../notifications/intent';
import type { NoticeSubject } from '$lib/notices/links';

// ============================================================================
// Action Configuration Types
// ============================================================================

/**
 * Complete configuration for an action
 */
export interface ActionConfig {
  /** Unique identifier for this action (e.g., 'createTask', 'updateUser') */
  key: string;

  /** Human-readable description of what this action does */
  description: string;

  /** GraphQL query/mutation ID from QIDS OR a custom handler function */
  graphqlOperation: string | ActionExecutionHandler;

  /** Parameter validation schema */
  paramSchema: ParamSchema;

  /** Authorization rules that must be satisfied */
  authRules: AuthRule[];

  /**
   * Principal kinds allowed to invoke this action (static authz layer,
   * see src/lib/server/authz/). Defaults to ['user', 'serviceAdmin'] —
   * today's reachability. Add 'apiKey' to expose the action to API keys
   * via /api/v1/actions (replaces the old hardcoded ALLOWED_ACTIONS list).
   */
  access?: import('../authz/types.js').PrincipalKind[];

  /** Notification configuration (optional) */
  notification?: NotificationConfig;

  /**
   * What this action changed, for every screen that shows it — separate from
   * `notification`, which talks to people (docs/done/PLAN_REALTIME_MIGRATION.md §3).
   * Published on every success; the realtime contract test requires it of
   * every writing action not on its legacy list.
   */
  realtime?: RealtimeConfig;

  /** Update strategy for client-side updates (optional) */
  updateStrategy?: UpdateStrategy;

  /**
   * Consent-event mapping for actions that ratify a group decision
   * (PLAN_action_migration_vs_p2p §6.3).
   *
   * When present, /api/action mirrors the action into a signed ConsentEvent
   * (Phase 1 shadow signing). The action's params map 1:1 to the event's
   * predicate (PLAN_action_migration_vs_p2p D-10). Absent ⇒ legacy mutation
   * only, no shadow event.
   */
  consentSpec?: ConsentSpec;
}

/**
 * Declarative mapping from an action invocation to a ConsentEvent. Lets
 * existing actions emit shadow-signed events without touching call sites.
 *
 * For poly-actions that branch on a param value (e.g. addVote with
 * type=tosplit|pend|sheirutpend|...), `action` and `subjectType` can be
 * functions that derive the right value from params. They can also return
 * `null` to indicate "no consent event for this invocation" — used when only
 * some branches of a poly-action ratify a group decision.
 */
export interface ConsentSpec {
  /** Dotted action name (e.g., 'tosplit.vote'). String or per-invocation deriver. */
  action: string | ((params: Record<string, unknown>) => string | null);

  /** Type tag for ConsentEvent.subject.type. String or per-invocation deriver. */
  subjectType: string | ((params: Record<string, unknown>) => string);

  /** Name of the action param that holds the subject id */
  subjectIdParam: string;

  /**
   * Whether this event ratifies a group decision (needs QuorumProof).
   * Maps to PLAN_rikma_as_state_machine §8.2 — informs the verifier whether
   * to expect a `quorum` field.
   */
  requireConsensus?: boolean;

  /**
   * Restime resolution mode (PLAN_restime_in_signed_chain §10).
   *   - 'project'  → look up the parent project's restimeMs
   *   - 'ratson'   → look up the parent ratson's restimeMs
   *   - 'custom'   → predicateFromParams must include `restimeMs`
   *   - undefined  → no restime applies (immediate decision)
   */
  restimeFrom?: 'project' | 'ratson' | 'custom';

  /**
   * Pure mapping from action params to event.predicate. If omitted, the
   * predicate is `{ ...params, [subjectIdParam]: undefined, userId: undefined }`
   * — the subject id moves to ConsentEvent.subject.id and userId is bound at
   * sign time from the session, not from the payload.
   */
  predicateFromParams?: (params: Record<string, unknown>) => Record<string, unknown>;

  /**
   * Optional: which existing event ids this one descends from. Default: an
   * empty array (caller assembles the DAG). For votes, typically the
   * proposal-creation event.
   */
  parentsFromParams?: (params: Record<string, unknown>) => string[];

  /**
   * Which rikma this event belongs to — the shadow-sign path uses it to route
   * the event into the project's Space (relay log) so the distributed replica
   * fills up alongside the consent mirror. When omitted, the default
   * derivation is `params.projectId ?? params.pid`. Return null for events
   * with no project context (they stay mirror-only).
   */
  projectIdFromParams?: (params: Record<string, unknown>) => string | null;
}

/**
 * Custom action execution handler
 */
export type ActionExecutionHandler = (
  params: Record<string, any>,
  context: ActionContext,
  util: {
    strapi: any;
    notifier?: any;
  }
) => Promise<any>;

/**
 * Parameter validation schema
 */
export type ParamSchema = Record<string, ParamRule>;

/**
 * Validation rules for a single parameter
 */
export interface ParamRule {
  /** Expected type of the parameter */
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';

  /** Whether this parameter is required */
  required: boolean;

  /** Custom validation function (optional) */
  validate?: (value: any) => boolean;

  /** Human-readable description of validation requirements */
  description?: string;
}

// ============================================================================
// Authorization Types
// ============================================================================

/**
 * Authorization rule configuration
 */
export interface AuthRule {
  /** Type of authorization check */
  type: 'jwt' | 'self' | 'projectMember' | 'sheirutCustomer' | 'sheirutpendRequester' | 'forumParticipant' | 'role' | 'custom' | 'or';

  /** Configuration specific to the auth rule type */
  config?: AuthRuleConfig;

  /** Error message to return if authorization fails */
  errorMessage?: string;
}

/**
 * Configuration for authorization rules
 */
export interface AuthRuleConfig {
  /**
   * Parameter name holding the target user id (for the `self` check). Supports
   * dot-notation for nested params. Defaults to 'userId'. The rule passes only
   * when this param equals the acting user's id (context.userId), so a client
   * cannot perform the action on another user's behalf.
   */
  userIdParam?: string;

  /** Parameter name containing project ID (for projectMember check) */
  projectIdParam?: string;

  /**
   * projectMember only: also admit a member of a partner rikma — someone who
   * signs this rikma's value decisions through a rikma-stake
   * (PLAN_RIKMA_AS_PARTNER §2.1, `$lib/server/stake/quorum`). Set it on the
   * actions that vote or counter on what moves their share, never on the rest
   * of the host's moach.
   */
  orStakeSigner?: boolean;

  /** Parameter name containing sheirutpend ID (for sheirutpendRequester check) */
  sheirutpendIdParam?: string;

  /** Parameter name containing sheirut ID (for sheirutCustomer check) */
  sheirutIdParam?: string;

  /** Parameter name containing forum ID (for forumParticipant check) */
  forumIdParam?: string;

  /** Required role name (for role check) */
  requiredRole?: string;

  /** Custom authorization function (for custom check) */
  checkFunction?: (
    userId: string,
    params: Record<string, any>,
    context: ActionContext
  ) => Promise<AuthorizationResult>;

  /** Sub-rules for 'or' type — passes if ANY sub-rule passes */
  rules?: AuthRule[];
}

/**
 * Result of an authorization check
 */
export interface AuthorizationResult {
  /** Whether the user is authorized */
  authorized: boolean;

  /** Reason for denial (if not authorized) */
  reason?: string;
}

// ============================================================================
// Notification Types
// ============================================================================

/**
 * Notification configuration for an action
 */
export interface NotificationConfig {
  /**
   * Whether this run notifies at all; omitted = always. False for a run that
   * changed nothing anyone needs to hear about (a repeat call that returned
   * what already existed).
   */
  when?: (params: Record<string, any>, result: any) => boolean;

  /** Rules for determining who receives notifications */
  recipients: RecipientRule;

  /** Notification content templates (multilingual) */
  templates: NotificationTemplates;

  /**
   * When the words depend on what the run did (an edit that applied vs. one
   * that opened a vote), the templates for this run; `undefined` = `templates`.
   * Pair it with an `intent` function so the channels follow the same fork.
   */
  templatesFor?: (params: Record<string, any>, result: any) => NotificationTemplates | undefined;

  /**
   * What the notification asks of its reader — the channels follow from it
   * (`src/lib/server/notifications/intent.ts`). A function when it depends on
   * the run (a plain vote is `ambient`, a counter in that vote is `consent`).
   */
  intent?: IntentSource;

  /**
   * Legacy: an explicit channel list. Ignored when `intent` is set. Being
   * replaced action by action (docs/done/PLAN_REALTIME_MIGRATION.md §6) — the
   * notifications contract test holds the list of files that still use it.
   */
  channels?: NotificationChannel[];

  /**
   * The rikma vote this notification is about, when it is about one. For a
   * `consent` / `review` notice the orchestrator then says what waits — who, for
   * what, the figures, when silence completes it — in each reader's language,
   * and offers both places to answer: the rikma's vote page and the heart
   * filtered to it (`src/lib/server/notices/subjectNotice.ts`). Null on a run
   * that has no such item; the templates then go out as they are.
   */
  subject?: (params: Record<string, any>, result: any) => NoticeSubject | null;

  /**
   * With a `subject`, what becomes of the action's own body:
   * - `replace` (default) — the sentence takes its place; the body only said
   *   "there is a request".
   * - `before` — the sentence, then the body: the body says what the sentence
   *   cannot (a counter's "8 instead of 5" and its reason).
   * - `links` — the body stays as it is and only the links are added: it is
   *   written for this reader, and may say what the generic sentence must not
   *   (a funder's pledge does not pass by their silence).
   */
  subjectText?: 'replace' | 'before' | 'links';

  /** Email template component name (optional, defaults to 'SimpleNuti') */
  emailTemplate?: string;

  /** Extra props passed directly to the email template (for templates beyond SimpleNuti) */
  emailTemplateData?: Record<string, any>;

  /** Additional metadata for notifications */
  metadata?: NotificationMetadata;
}

/**
 * Rules for selecting notification recipients
 */
export interface RecipientRule {
  /** Type of recipient selection strategy */
  type: 'projectMembers' | 'specificUsers' | 'skillBased' | 'custom' | 'meetingParticipants' | 'askParticipants';

  /** Configuration for recipient selection */
  config?: RecipientRuleConfig;
}

/**
 * Configuration for recipient selection
 */
export interface RecipientRuleConfig {
  /** Parameter name containing project ID */
  projectIdParam?: string;

  /** Parameter name containing array of user IDs */
  userIdsParam?: string;

  /** Parameter name containing the meeting (pgisha) ID (for meeting participants) */
  meetingIdParam?: string;

  /** Parameter name containing forum ID */
  forumIdParam?: string;

  /** Parameter name containing ask ID (for ask participants) */
  askIdParam?: string;

  /** Whether to exclude the action initiator from notifications */
  excludeSender?: boolean;

  /**
   * The authenticated user did not do this: the call came through their key on
   * behalf of a stranger (a storefront reporting a buyer's order). They are told
   * off the site like any other recipient — the rule that nobody is pushed or
   * emailed about their own act does not apply to something they did not do.
   */
  notifyActorOffSite?: boolean;

  /** Required skills for skill-based selection */
  skills?: string[];

  /** Custom GraphQL query for recipient selection */
  customQuery?: string;
}

/**
 * Multilingual notification content templates
 */
export interface NotificationTemplates {
  /** Notification title in different languages */
  title: LanguageStrings;

  /** Notification body in different languages */
  body: LanguageStrings;
}

/**
 * Strings in multiple languages
 */
export interface LanguageStrings {
  he: string;
  en: string;
  ar?: string;
  /** Filled where the words come from the notices' JSON (`subject`), which speaks every site language. */
  ru?: string;
  es?: string;
  fr?: string;
  zh?: string;
  hi?: string;
  ja?: string;
}

/**
 * Available notification channels
 */
export type NotificationChannel = 'socket' | 'email' | 'telegram' | 'push';

/**
 * Additional metadata for notifications
 */
export interface NotificationMetadata {
  /** Icon URL for the notification */
  icon?: string;

  /** URL to navigate to when notification is clicked */
  url?: string;

  /** Priority level of the notification */
  priority?: 'low' | 'normal' | 'high';

  /** Project picture URL */
  projectPic?: string;

  /** Any additional custom data */
  [key: string]: any;
}

// ============================================================================
// Update Strategy Types
// ============================================================================

/**
 * Client-side update strategy configuration
 */
export interface UpdateStrategy {
  /**
   * Type of update strategy. `refetchScope` re-reads lev slices
   * (`config.dataKeys` = keys of levSliceRegistry, `config.projectId` narrows
   * it to one rikma) on the lev pages of everyone the action's socket
   * notification reaches — how a vote one member casts shows up on the cards
   * the others have open, instead of their stale copy being signed later.
   */
  type: 'fullRefresh' | 'partialUpdate' | 'refetchScope' | 'optimistic' | 'none';

  /** Configuration for the update strategy */
  config?: UpdateStrategyConfig;
}

/**
 * Configuration for update strategies
 */
export interface UpdateStrategyConfig {
  /** Data keys to refresh (for partialUpdate) */
  dataKeys?: string[];

  /** Name of client-side update function to call */
  updateFunction?: string;

  /** Additional configuration data */
  [key: string]: any;
}

// ============================================================================
// Action Execution Types
// ============================================================================

/**
 * Context information for action execution
 */
export interface ActionContext {
  /** User ID of the action initiator */
  userId: string;

  /** JWT token for authentication */
  jwt: string;

  /** User's preferred language */
  lang: string;

  /** Fetch function for making HTTP requests */
  fetch: typeof globalThis.fetch;

  /**
   * The browser tab that ran the action (`x-client-id`). Realtime changes
   * carry it so that tab skips its own echo while the user's other tabs and
   * devices still update. Absent for server-side and API-key callers.
   */
  clientId?: string;

  /**
   * Set by the authorization engine, never by a client: the caller was admitted
   * by `projectMember` + `orStakeSigner` as a member of a partner rikma, not of
   * this one (the project id named here). An action that also serves internal
   * kinds refuses them there (PLAN_RIKMA_AS_PARTNER §2.1).
   */
  stakeSignerOf?: string;

  /**
   * Set only by a server endpoint that takes in a stranger's request on a
   * public page (PLAN_LEADS L4: "ask about this product"). Nothing a client
   * sends can set it — `/api/action` builds the context itself — so an
   * action may let it through a rule that otherwise needs a member.
   * `offsiteDeal`: startOffsiteDeal recording, by hand, a customer who left
   * no details (PLAN_OFFSITE_CLIENT) — it widens nothing but that one check.
   */
  intake?: 'publicProduct' | 'offsiteDeal';

  /**
   * Set only by the server: who, of the people paying for a wish together, made this
   * move (PLAN_GROUP_BUYERS §3). Towards the supplier the buyers are one side, so the
   * action runs as the wish's owner; this is who not to tell of it.
   */
  payer?: string;
}

/**
 * Who sees an action's change on their screens.
 * - `project` — every member of each `project:<pid>` among the scopes (the
 *   default when there is one);
 * - `parties` — only `partiesFrom`, for bilateral flows (a sale claim, a deal, a wish);
 * - `self` — only the actor's own tabs and devices (the default otherwise).
 * The actor is always included: their other devices need it too.
 */
export type RealtimeAudience = 'project' | 'parties' | 'self';

export interface RealtimeConfig {
  /** Scopes from `$lib/realtime/scopes` — build them with `scope()` / `scopeList()`. */
  scopes: (params: Record<string, any>, result: any, context: ActionContext) => string[];
  audience?: RealtimeAudience;
  /**
   * The user ids the change is about beside the actor — the whole audience for
   * `parties`, added to the members for `project` (a candidate or a customer who
   * is not a member yet).
   */
  partiesFrom?: (params: Record<string, any>, result: any) => Array<string | number | null | undefined>;
}

/**
 * Result of action execution
 */
export interface ActionResult {
  /** Whether the action succeeded */
  success: boolean;

  /** Data returned from the action (if successful) */
  data?: any;

  /** Update strategy to apply on the client */
  updateStrategy?: UpdateStrategy;

  /** Error information (if failed) */
  error?: ActionError;
}

/**
 * Error information
 */
export interface ActionError {
  /** Error code for programmatic handling */
  code: string;

  /** Human-readable error message */
  message: string;

  /** Additional error details */
  details?: any;
}

// ============================================================================
// User Profile Types
// ============================================================================

/**
 * User profile information for notifications
 */
export interface UserProfile {
  /** User ID */
  id: string;

  /** Username */
  username: string;

  /** Email address */
  email: string;

  /** Preferred language */
  lang: string;

  /** Telegram ID (optional) */
  telegramId?: string;

  /** Whether user has opted out of email notifications */
  noMail?: boolean;

  /** User's registered devices for push notifications */
  machshirs: DeviceInfo[];
}

/**
 * Device information for push notifications
 */
export interface DeviceInfo {
  /** Device ID */
  id: string;

  /** Device attributes */
  attributes?: {
    /** Push notification endpoint configuration */
    jsoni?: any;

    /** Additional device metadata */
    [key: string]: any;
  };
}

// ============================================================================
// Validation Types
// ============================================================================

/**
 * Result of parameter validation
 */
export interface ValidationResult {
  /** Whether validation passed */
  valid: boolean;

  /** List of validation errors (if any) */
  errors: string[];
}

// ============================================================================
// Notification Payload Types
// ============================================================================

/**
 * Notification payload sent to users
 */
export interface NotificationPayload {
  /** Action key that triggered the notification */
  actionKey: string;

  /** Notification title in multiple languages */
  title: LanguageStrings;

  /** Notification body in multiple languages */
  body: LanguageStrings;

  /** Additional metadata */
  metadata?: NotificationMetadata;

  /** Action-specific data */
  data?: any;
}

// ============================================================================
// Action Request/Response Types
// ============================================================================

/**
 * Action request from client
 */
export interface ActionRequest {
  /** Action key to execute */
  actionKey: string;

  /** Parameters for the action */
  params: Record<string, any>;
}

/**
 * Action response to client
 */
export interface ActionResponse {
  /** Whether the action succeeded */
  success: boolean;

  /** Data returned from the action (if successful) */
  data?: any;

  /** Error information (if failed) */
  error?: {
    code: string;
    message: string;
    details?: any;
  };

  /** Update strategy to apply on the client */
  updateStrategy?: UpdateStrategy;
}
