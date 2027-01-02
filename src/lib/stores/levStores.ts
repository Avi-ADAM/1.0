// src/lib/stores/levStores.ts
import { writable, get, type Writable } from 'svelte/store';
import { theme, THEMES } from './theme.js';

// ========== Type Definitions ==========

/** User profile data */
export interface UserData {
  id: string;
  username: string;
  email: string;
  profilePic?: string;
  lang: string;
  total: number;
}

/** Project data */
export interface ProjectData {
  id: string;
  attributes: {
    projectName: string;
    /** ISO-4217 code this rikma keeps its books in; null = legacy = ILS. */
    currencyCode?: string | null;
    restime?: any;
    profilePic?: {
      data?: {
        attributes: {
          url: string;
        };
      };
    };
    user_1s: {
      data: Array<{ id: string }>;
    };
  };
}

/** Pending mission data */
export interface PendMissionData {
  id: string;
  projectId: string;
  name: string;
  users: Array<{
    users_permissions_user: { data: { id: string } };
    what: boolean;
    order?: number;
    zman?: string | Date;
    createdAt?: string | Date;
    [key: string]: any;
  }>;
  messages: any[];
  priority?: number;
  /** Location component (location_mode, lat, lng, radius, location_hint) */
  location?: any;
  [key: string]: any;
}

/** Mission in progress data */
export interface InProgressMissionData {
  id: string;
  projectId: string;
  name: string;
  assignedTo: string;
  progress: number;
  priority?: number;
  activeTimer?: any; // Structure from STRAPI
  zman?: number; // Calculated total time
  running?: boolean; // Calculated active state
  [key: string]: any;
}

/** Approval request data */
export interface ApprovalData {
  id: string;
  projectId: string;
  type: string;
  priority?: number;
  [key: string]: any;
}

/** Ask/join request data */
export interface AskData {
  id: string;
  projectId: string;
  userId: string;
  viewerId?: string;
  priority?: number;
  [key: string]: any;
}

/** Asked resources data (askms - resource requests you've received) */
export interface AskedResourceData {
  id: string;
  projectId: string;
  uid: string;
  username: string;
  requestType?: string;
  priority?: number;
  price?: number;
  easy?: number;
  spnot?: string;
  descrip?: string;
  hm?: number;
  myp?: number;
  kindOf?: string;
  spid?: string;
  deadline?: string;
  sqadualedf?: string;
  /** Recurring expense terms (per-cycle cost, monthly/yearly approval). */
  recurring?: boolean;
  cycleSize?: number;
  openName?: string;
  omid?: string;
  askId?: string;
  users?: any[];
  [key: string]: any;
}

/** Resource Suggestion data (huca) */
export interface ResourceSuggestionData {
  id: string; // open mashaabim id
  projectId: string; // will be extracted from project relation
  oid: string; // user's SP id
  priority?: number;

  // Basic info from open_mashaabim
  spnot?: string;
  price?: number;
  easy?: number;
  kindOf?: string;
  mashname?: string;
  descrip?: string;
  sqedualed?: string;
  sqedualedf?: string;
  sqadualed?: string; // start date (correct Strapi field name)
  sqadualedf?: string; // end date (correct Strapi field name)

  // Recurring expense terms (open-ended monthly/yearly cost, monthly approval)
  recurring?: boolean;
  cycleSize?: number;

  // Derived/Related
  myp?: number; // from user SP
  declineddarra?: string[]; // IDs of declined open_mashaabims from SP

  // Project info embedded if needed, or fetched via helpers
  projectName?: string;
  srcb?: string;

  [key: string]: any;
}

/** Suggestion data */
export interface SuggestionData {
  id: string;
  projectId: string;
  content: string;
  priority?: number;
  projectDetails?: {
    name: string;
    description?: string;
    src?: string;
    membersCount?: number;
    memberIds?: string[];
    restime?: any;
  };
  [key: string]: any;
}

/** Pending resource data */
export interface PendResourceData {
  id: string;
  projectId: string;
  resourceType: string;
  priority?: number;
  /** Location component (location_mode, lat, lng, radius, location_hint) */
  location?: any;
  [key: string]: any;
}

/** Resource request data */
export interface ResourceRequestData {
  id: string;
  projectId: string;
  requestType: string;
  priority?: number;
  [key: string]: any;
}

/** Profit distribution request data */
/** Platform (1💗1) service-share line attached to a proposal, summed from the
 *  tosplit's `siteShareHalukas` (SITE_SHARE_TRANSFER_SPEC.md §7). Present only
 *  when the cross-rikma fields are live; `undefined` otherwise. */
export interface HalukaSiteShare {
  /** Total amount routed to the platform for this proposal. */
  amount: number;
  /** All linked transfers confirmed by both sides. */
  confirmed: boolean;
  /** The giver(s) have marked the money as sent. */
  senderconf: boolean;
  /** Original suggestion before any adjustment (reports). */
  proposedAmount?: number;
  /** 'as_is' | 'less' | 'more'. */
  adjustDirection?: string;
  adjustReason?: string | null;
}

export interface HalukaData {
  id: string;
  projectId: string;
  amount: number;
  priority?: number;
  siteShare?: HalukaSiteShare;
  [key: string]: any;
}

/** Welcome message data */
export interface WelcomeData {
  id: string;
  projectId: string;
  message: string;
  priority?: number;
  details?: string;
  pd?: string;
  username?: string;
  [key: string]: any;
}

/** Money transfer data */
export interface TransferData {
  id: string;
  projectId: string;
  amount: number;
  priority?: number;
  [key: string]: any;
}

/** Decision data */
export interface DecisionData {
  id: string;
  projectId: string;
  decision: string;
  priority?: number;
  myid?: string;
  kind?: string;
  spdata?: any;
  newpicid?: string;
  [key: string]: any;
}

/** Sale data (sheirut - approved product/service sale) */
export interface SaleData {
  currency?: string | null;
  id: string;
  projectId: string;
  projectName?: string;
  projectSrc?: string;

  // Customer info
  /** Everyone who pays for this deal; `customerId` is the one this view is about. */
  customers?: { id: string; username: string }[];
  customerId: string;
  customerName: string;
  customerSrc?: string;

  // Product details
  productId?: string | null;
  name: string;
  descrip?: string;
  price: number;
  quant: number;
  total: number;
  kindOf?: string;
  startDate?: string;
  finnishDate?: string;
  productPic?: string;

  // Status flags
  isApruved: boolean;
  iGotIt: boolean; // Customer confirmed delivery
  iTransferMoney: boolean; // Customer says they transferred money
  moneyTransfered: boolean; // Project confirmed money arrived
  productExepted: boolean; // Product delivered

  // Money handling
  iCanGetMonay?: {
    id: string;
    username: string;
    profilePic?: string;
  }[];  // manyToMany - list of project members who can receive money
  iTransferedTo?: {
    id: string;
    username: string;
    profilePic?: string;
  };
  iGotMoney?: any[]; // Component (repeatable) for who got paid

  // Delivery confirmation voting
  weFinnish: any[]; // Array of Vote relations

  // Communication
  forumId?: string;
  messages?: any[];

  // Haluka (money transfer tracking)
  halukaId?: string | null;
  halukaForumId?: string | null;
  senderconf?: boolean;
  halukaConfirmed?: boolean;

  // Site-share income (platform rikma is the receiver): one transfer Haluka per
  // contributing member (giver → chosen volunteer), each confirmed both-sides.
  isSiteShareIncome?: boolean;
  transferHalukas?: {
    id: string;
    amount?: number | null;
    senderconf: boolean;
    confirmed: boolean;
    forumId?: string | null;
    sender?: { id: string; username: string; profilePic?: string } | null;
    receiver?: { id: string; username: string; profilePic?: string } | null;
  }[];

  // Additional fields
  matanots?: any[];
  equaliSplited?: boolean;
  oneTime?: boolean;
  myid?: string;

  [key: string]: any;
}

/** Product Request data (sheirutpend) */
export interface ProductRequestData {
  id: string;
  projectId: string;
  projectName?: string;
  projectSrc?: string;

  // Requester info
  userId: string;
  username: string;
  userSrc?: string;

  // Request details
  name: string; // from sheirut
  descrip?: string; // from sheirut
  price: number;
  quant: number;
  total: number;
  kindOf?: string;
  startDate?: string;
  finishDate?: string;

  // Metadata & Social
  vots: any[];
  messages?: any[];
  priority?: number;
  myid?: string;
  createdAt: string;

  // Relations
  sheirutId?: string;
  matanots?: any[];
  timegramaId?: string;
  timegramaDate?: string;

  [key: string]: any;
}

/** A community volunteer's pending proposal on a wish I own (concierge).
 *  A member responded positively to an openMission I published from my wish
 *  (applyToMission → kind 'custom_offer', status 'suggested', open_mission set).
 *  Surfaced as an ask-like lev card so I can accept (acceptRatsonProposal) or
 *  reject (rejectRatsonProposal) the volunteer. See PLAN_MISSION_AI / concierge. */
export interface WishOfferData {
  id: string;              // ratson_proposal id
  projectId: string;       // '' — concierge wishes are project-less
  priority?: number;

  // The wish (ratson) this offer is for
  ratsonId: string;
  ratsonName: string;
  ratsonDesc?: string;
  ratsonLogo?: string;

  // The volunteer who offered
  volunteerId: string;
  volunteerName: string;
  volunteerSrc?: string;

  // What was offered (the published openMission / matched need)
  missionName: string;
  hours?: number | null;
  price?: number | null;
  currency?: string | null;
  coveredIdx?: string | null;

  // Coordination chat forum (owner ↔ volunteer), lazily created on first open
  forumId?: string | null;

  createdAt?: string;
  myid?: string;
  [key: string]: any;
}

/** A committed-but-unpaid site-share contribution this member still owes to the
 *  platform (1💗1). Surfaced as a swiper card so the member can pick a volunteer
 *  receiver and send the transfer (PLAN_SITE_SHARE_PER_MEMBER §5, M4). */
export interface SiteSharePayableData {
  contributionId: string;
  amount: number;
  projectId: string;        // the giving rikma (where the member is a member)
  reciveProjectId?: string; // the platform rikma receiving the income
  sheirutId?: string;
  volunteers: { id: string; username: string; profilePic?: string }[];
  rikmaName?: string;
  rikmaLogo?: string;
  // Transfer state — set once createSiteShareTransfer has run. When `halukaId`
  // is present the card switches from "pick a receiver & send" to the
  // both-sides confirmation flow (chat + "I sent", like the regular transfer).
  halukaId?: string | null;
  transferSenderconf?: boolean;
  transferConfirmed?: boolean;
  transferForumId?: string | null;
  receiver?: { id: string; username: string; profilePic?: string } | null;
  [key: string]: any;
}

/**
 * An OPEN (pending) site-share decision whose split is no longer shown as a
 * haluka card (e.g. the split auto-approved by time). Surfaced as a dedicated
 * swiper card that explains the already-approved split and asks the member to
 * ratify their personal giving. Replaces the old top-of-page reminder banner.
 */
export interface OpenSiteShareDecisionData {
  contributionId: string;
  tosplitId: string;
  projectId: string;          // the giving rikma
  reciveProjectId?: string;   // the platform rikma
  projectName?: string;
  projectLogo?: string;
  proposedAmount: number;
  basisAmount: number;
  [key: string]: any;
}

/**
 * One stipend cycle a funder owes (PLAN_STIPEND §6). `amount` is already
 * capped by the monthly ceiling, the pledge's remaining budget and the
 * program's — the funder confirms a derived number, never types one.
 */
export interface StipendPayableData {
  pledgeId: string;
  projectId: string;
  recipientId: string;
  recipientName: string;
  hours: number;
  amount: number;
  gross: number;
  cappedBy: 'monthlyCap' | 'totalCap' | 'programCap' | null;
  /** This settlement finishes the pledge's budget — the last cycle. */
  exhausts: boolean;
  stipendRate: number;
  mode: 'equity' | 'advance' | 'gift';
  cycleStart: string;
  cycleEnd: string;
  [key: string]: any;
}

/**
 * Money a funder marked as sent that I (the recipient) have not answered yet.
 * Confirming is what lets the equity lines count; saying nothing for the
 * rikma's restime does the same, and "nothing arrived" is a counter of 0.
 */
export interface StipendConfirmationData {
  paymentId: string;
  pledgeId: string | null;
  projectId: string | null;
  projectName?: string;
  funderId: string | null;
  funderName: string;
  funderPic?: string | null;
  amount: number;
  hours: number;
  stipendRate: number;
  mode: 'equity' | 'advance' | 'gift';
  cycleStart: string | null;
  cycleEnd: string | null;
  halukaId?: string | null;
  [key: string]: any;
}

/**
 * A cycle that was settled **before** the money moved (PLAN_STIPEND §6).
 *
 * Closing a cycle and transferring it are two different acts, and the pay card
 * used to fuse them: pressing "pay" testified that the money had gone out,
 * which for most people it had not. Answering "not yet" produces this instead —
 * the amount is fixed at the derived number, nothing is claimed to have been
 * sent, no clock runs, and both sides get the same card with a chat to arrange
 * it in.
 *
 * `side` is which of the two is looking: the funder gets "I sent it", the
 * recipient gets "it arrived".
 */
export interface StipendTransferData {
  paymentId: string;
  pledgeId: string | null;
  projectId: string | null;
  projectName?: string;
  side: 'funder' | 'recipient';
  funderId: string | null;
  funderName: string;
  funderPic?: string | null;
  recipientId: string | null;
  recipientName: string;
  recipientPic?: string | null;
  amount: number;
  hours: number;
  stipendRate: number;
  mode: 'equity' | 'advance' | 'gift';
  cycleStart: string | null;
  cycleEnd: string | null;
  halukaId: string | null;
  forumId: string | null;
  senderconf?: boolean;
  confirmed?: boolean;
  missionNames?: string[];
  missions?: Array<{ id: string; name: string }>;
  [key: string]: any;
}

/**
 * **What I have earned this cycle that nobody has paid me yet** — the
 * recipient's half of a stipend (PLAN_STIPEND §6, §8).
 *
 * The funder always had this number: it is the pay card. The person actually
 * living on the money had no screen showing it anywhere, in the one feature
 * whose entire point is that they can count on it (docs/inprogress/FIXES.md §10).
 *
 * Nothing here is actionable, and that is honest — the next move is the
 * funder's. The card exists so the recipient can see the month adding up
 * instead of finding out when (or whether) it arrives.
 */
export interface StipendAccrualData {
  pledgeId: string;
  projectId: string | null;
  projectName?: string;
  funderId: string | null;
  funderName: string;
  hours: number;
  amount: number;
  gross?: number;
  cappedBy?: string | null;
  stipendRate: number;
  mode: 'equity' | 'advance' | 'gift';
  cycleStart: string | null;
  cycleEnd: string | null;
  missionNames?: string[];
  equityDebit?: number;
  [key: string]: any;
}

/** Filter configuration for what to display */
export interface MilonConfig {
  hachla: boolean;   // החלטות
  fiap: boolean;     // אישורים
  welc: boolean;     // ברוכים הבאים
  sugg: boolean;     // הצעות
  pend: boolean;     // ממתינים
  asks: boolean;     // בקשות
  betaha: boolean;   // בתהליך
  desi: boolean;     // החלטות
  ppmash: boolean;   // משאבים ממתינים
  pmashs: boolean;   // הצעות משאבים
  pmaap: boolean;    // בקשות משאבים
  askmap: boolean;   // בקשות משאבים ממני
  sheirutp: boolean; // בקשות שירות/מוצר
  sales: boolean;    // מכירות מאושרות
  purchases: boolean;// קניות שלי
  vidu: boolean;     // העברות כספים
}

// ========== Raw Data Stores ==========

/** User profile data */
export const userStore: Writable<UserData | null> = writable(null);

/** All projects the user is member of */
export const projectsStore: Writable<ProjectData[]> = writable([]);

/** Pending missions (pends) */
export const pendsStore: Writable<PendMissionData[]> = writable([]);

/** Missions in progress (mtaha) */
export const mtahaStore: Writable<InProgressMissionData[]> = writable([]);

/** Personal acts store (myacts) */
export const myActsStore: Writable<any[]> = writable([]);

/** Resource suggestions (huca) */
export const resourceSuggestionsStore: Writable<ResourceSuggestionData[]> = writable([]);

/** Mission approval requests (fiapp) */
export const fiappStore: Writable<ApprovalData[]> = writable([]);

/** Join requests to missions (askedcoin) */
export const askedStore: Writable<AskData[]> = writable([]);

/** Asked resources (askms - resource requests you've received) */
export const askedResourcesStore: Writable<AskedResourceData[]> = writable([]);

/** Suggested missions (meData) */
export const suggestionsStore: Writable<SuggestionData[]> = writable([]);

/** Pending resources (pmashes) */
export const pmashesStore: Writable<PendResourceData[]> = writable([]);

/** Resource requests (wegets) */
export const wegetsStore: Writable<ResourceRequestData[]> = writable([]);

/** Profit distribution requests (haluask) */
export const halukasStore: Writable<HalukaData[]> = writable([]);

/** Welcome messages (walcomen) */
export const welcomeStore: Writable<WelcomeData[]> = writable([]);

/** Money transfers (tverias) */
export const transfersStore: Writable<TransferData[]> = writable([]);

/** Decisions (hachlatot) */
export const decisionsStore: Writable<DecisionData[]> = writable([]);

/** Product requests (sheirutpends) */
export const sheirutpStore: Writable<ProductRequestData[]> = writable([]);

/** Approved sales (sheiruts) */
export const salesStore: Writable<SaleData[]> = writable([]);

/** My purchases (sheiruts where I am the customer) */
export const purchasesStore: Writable<SaleData[]> = writable([]);

/** Community volunteer offers on wishes I own (concierge) — pending my accept/reject */
export const wishOffersStore: Writable<WishOfferData[]> = writable([]);

// ========== Loading Mode ==========

/**
 * Tracks what data is currently in the stores.
 * 'none'    — stores are empty (cold start, no snapshot)
 * 'partial' — one or more quantum slices loaded, but not the full query 83
 * 'full'    — full initializeLevData cycle completed (snapshot-safe)
 */
export const dataMode: Writable<'none' | 'partial' | 'full'> = writable('none');

/**
 * What the heart shows when it is *not* the server's current answer: the copy
 * this device saved, or a load that stopped halfway. Null = the server's answer.
 * `savedAt` is when that copy was true (null = some of it never arrived);
 * `failures` is how many loads in a row did not complete (0 = the first is still running).
 */
export const levCopy: Writable<{ savedAt: number | null; failures: number } | null> = writable(null);

/**
 * Per-type record of which project IDs have been covered by a slice load.
 * typeKey → string[] of project IDs.  Merged (never replaced) by loadLevSlice.
 */
export const loadedScopes: Writable<Record<string, string[]>> = writable({});

/** Committed-but-unpaid site-share contributions I still owe the platform */
export const siteSharePayablesStore: Writable<SiteSharePayableData[]> = writable([]);

/** Open (pending) site-share decisions whose split already auto-approved */
export const openSiteShareDecisionsStore: Writable<OpenSiteShareDecisionData[]> = writable([]);

/**
 * Subsistence-stipend cycles I owe as a funder (PLAN_STIPEND §8). The amount
 * is computed server-side from approved hours, so the card shows the number
 * the settlement will actually write — never an estimate.
 */
export const stipendPayablesStore: Writable<StipendPayableData[]> = writable([]);

/** Stipend money sent to me that I have not yet confirmed arrived */
export const stipendConfirmationsStore: Writable<StipendConfirmationData[]> = writable([]);

/** Stipend I have earned this cycle that has not been settled yet */
export const stipendAccrualsStore: Writable<StipendAccrualData[]> = writable([]);

/** Settled stipend cycles whose money has not moved yet — both sides see it */
export const stipendTransfersStore: Writable<StipendTransferData[]> = writable([]);

/**
 * My rikmas that put the stipend tool away (PLAN_PLUGINS): nothing new is
 * offered on their cards. Empty also while unread, so the offer stays.
 */
export const stipendPutAwayStore: Writable<string[]> = writable([]);

// ========== UI State Stores ==========

/** Current view mode: true = cards, false = coins */
export const isCardsView: Writable<boolean> = writable(true);

/**
 * How the heart is laid out.
 *
 * `list` is the condensed overview: one cheap row per item, expanded into its
 * full card on tap. `cards` is the swiper of full cards, `coins` the radial
 * canvas. The pair `isCardsView` above only ever knew about the last two, so it
 * is kept in sync from here for the pages that still read it.
 */
/** The notices view merged into `list` (docs/inprogress/PLAN_INNER_PAGES.md P2). */
export type LevView = 'list' | 'cards' | 'coins';

const LEV_VIEW_KEY = 'lev:view';

/**
 * First visit opens on the **coins**, everywhere.
 *
 * This used to be a performance decision — the overview on phones, where
 * mounting every card at once is what made the heart slow, and the swiper on
 * desktop where it never was — and the coin field was never offered because it
 * was the slowest of the three. It is not any more: it mounts one cheap circle
 * per item and exactly one full card, the open one (137 coins measured at 4,297
 * DOM nodes and no Swiper at all, against 31,540 and 129 before). So the
 * fallback goes back to being about the heart rather than about the machine.
 *
 * It is only a *fallback*: the moment a member picks a view it is remembered
 * here, per browser, and never overridden.
 */
function initialLevView(): LevView {
  if (typeof window === 'undefined') return 'coins';
  try {
    const saved = window.localStorage.getItem(LEV_VIEW_KEY);
    if (saved === 'list' || saved === 'cards' || saved === 'coins') return saved;
    // A member who had picked the notices view keeps it: it is the list now.
    if (saved === 'notices') return 'list';
  } catch {
    /* private mode / disabled storage — fall through to the default */
  }
  return 'coins';
}

export const levView: Writable<LevView> = writable(initialLevView());

levView.subscribe((v) => {
  if (typeof window === 'undefined') return;
  isCardsView.set(v !== 'coins');
  try {
    window.localStorage.setItem(LEV_VIEW_KEY, v);
  } catch {
    /* ignore */
  }
});

/**
 * How big a coin is in the coin view.
 *
 * This is not decoration. The coin view's oldest complaint is that older
 * members "מתקשים" with it — a 75px circle with 8px of text inside is below
 * both the WCAG 2.5.8 target-size floor and anything a 70-year-old will read,
 * and there was no way to change it. Three steps, remembered per browser, is
 * the concrete answer; `LevCoin` scales its type with the diameter so a larger
 * coin is a larger *word*, not just a larger circle.
 */
export type CoinSize = 's' | 'm' | 'l';

const COIN_SIZE_KEY = 'lev:coinSize';

function initialCoinSize(): CoinSize {
  if (typeof window === 'undefined') return 'm';
  try {
    const saved = window.localStorage.getItem(COIN_SIZE_KEY);
    if (saved === 's' || saved === 'm' || saved === 'l') return saved;
  } catch {
    /* private mode / disabled storage */
  }
  return 'm';
}

export const coinSize: Writable<CoinSize> = writable(initialCoinSize());

coinSize.subscribe((v) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COIN_SIZE_KEY, v);
  } catch {
    /* ignore */
  }
});

/**
 * Which face the coins wear.
 *
 * `plate` is the readable disc Stage 2 built — a light surface, the kind's
 * accent as a ring, every word in ordinary HTML. `classic` is the heart as it
 * was first drawn: each kind on the artwork its original coin was painted with,
 * and the kind lettered in gilt around the rim.
 *
 * It is a skin, not the old coin view. Both faces are the same `LevCoin`
 * element with the same accessible name, the same clock arc and the same
 * coverage of every kind — so choosing the one you like cannot cost you sight
 * of a consent item, which is exactly what choosing the old coin view did.
 *
 * The face is remembered per browser, but only once it is *chosen*. Until
 * then it belongs to the theme: the personal identity is the painted heart,
 * so it opens on `classic`; the professional identity is the quiet one, so it
 * opens on `plate`. Flipping the theme therefore flips the coins with it —
 * right up until the member touches the skin button, after which their pick
 * wins in both identities and the theme stops having an opinion.
 */
export type CoinSkin = 'plate' | 'classic';

/* A NEW key, deliberately. The previous one was written on every load —
   `subscribe` fires with the store's current value the moment it is
   registered — so the old key holds the last face the member *saw*, which
   cannot be told apart from a face they picked. Reading it here would leave
   every existing member pinned to the plate and make the theme default dead
   code. This key is written only from a real change, so its presence is the
   choice. The cost is one-off: someone who had picked `classic` before goes
   back to their theme's default until they pick again — and in the personal
   identity that default now *is* `classic`. */
const COIN_SKIN_KEY = 'lev:coinSkin:chosen';

/** The face an untouched browser opens on, per identity. */
function themeDefaultSkin(): CoinSkin {
  return get(theme) === THEMES.business ? 'plate' : 'classic';
}

/** The member's own pick, or `null` if they have never made one. */
function chosenCoinSkin(): CoinSkin | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.localStorage.getItem(COIN_SKIN_KEY);
    if (saved === 'plate' || saved === 'classic') return saved;
  } catch {
    /* private mode / disabled storage */
  }
  return null;
}

export const coinSkin: Writable<CoinSkin> = writable(chosenCoinSkin() ?? themeDefaultSkin());

let skinChosen = chosenCoinSkin() !== null;

/**
 * The member picking a face — and the only thing that counts as picking one.
 *
 * The obvious shape for this was a `coinSkin.subscribe` that persisted every
 * value and a flag saying "ignore the one I am about to write myself". It does
 * not work: `set` called from inside another store’s subscriber does not notify
 * synchronously — Svelte queues it — so the flag is already back to false by the
 * time the subscriber runs, and the first theme flip recorded itself as a
 * choice. Saying which operation this is, instead of guessing afterwards, has
 * no such window. The skin control calls this; nothing else should `set` the
 * store directly, or the pick will not survive a reload.
 */
export function chooseCoinSkin(next: CoinSkin): void {
  skinChosen = true;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COIN_SKIN_KEY, next);
    } catch {
      /* private mode / disabled storage */
    }
  }
  coinSkin.set(next);
}

/* Browser only. On the server this module is shared between requests, and a
   subscription that writes to a module-level store would let one request
   decide what the next one renders. */
if (typeof window !== 'undefined') {
  theme.subscribe(() => {
    if (skinChosen) return;
    coinSkin.set(themeDefaultSkin());
  });
}

/** Filter configuration for what to display */
export const milon: Writable<MilonConfig> = writable({
  hachla: true,   // החלטות
  fiap: true,     // אישורים
  welc: true,     // ברוכים הבאים
  sugg: true,     // הצעות
  pend: true,     // ממתינים
  asks: true,     // בקשות
  betaha: true,   // בתהליך
  desi: true,     // החלטות
  ppmash: true,   // משאבים ממתינים
  pmashs: true,   // הצעות משאבים
  pmaap: true,    // בקשות משאבים
  askmap: true,   // בקשות משאבים ממני
  sheirutp: true, // בקשות שירות
  sales: true,    // מכירות מאושרות
  purchases: true,// קניות שלי
  // Every `ani` LevCard can render needs its milon key here. The list view
  // gates rows on this store and LevCard gates its branches on the same map, so
  // a missing key is not "unfiltered" — it is a row that opens onto nothing.
  vidu: true      // העברות כספים
});

/** Current project filter (null = all projects) */
export const projectFilter: Writable<string | null> = writable(null);

// ========== Snapshot Helpers ==========

/** Current version of the snapshot data structure.
 *  v6 — saleClaim decisions carry a new `saleClaim` payload (reporter/holder,
 *  standing round, negom) plus `sale`/`reporter`/`negom` fields on the decision.
 *  v7 — the saleClaim payload now also carries start/finish dates and a
 *  free-text `note`/`notes` on `current`/`standing` (renegotiable).
 *  v8 — saleClaim payload adds `reporterName` (for labeling negom rounds by
 *  proposer in the side-by-side version history).
 *  v9 — the main lev query now selects the archive half of a Decision, so
 *  archive/edit proposals appear in `decisions`. A v8 snapshot was written
 *  from the query that lacked those fields and would keep hiding them. */
const SNAPSHOT_VERSION = 9;

/** Snapshot data structure for localStorage */
export interface SnapshotData {
  version: number;
  timestamp: number;
  data: {
    user: UserData | null;
    projects: ProjectData[];
    pends: PendMissionData[];
    mtaha: InProgressMissionData[];
    fiapp: ApprovalData[];
    asked: AskData[];
    askedResources: AskedResourceData[];
    suggestions: SuggestionData[];
    pmashes: PendResourceData[];
    wegets: ResourceRequestData[];
    halukas: HalukaData[];
    welcome: WelcomeData[];
    transfers: TransferData[];
    decisions: DecisionData[];
    resourceSuggestions: ResourceSuggestionData[];
    sheirutp: ProductRequestData[];
    sales: SaleData[];
    purchases: SaleData[];
    wishOffers: WishOfferData[];
  };
}

/**
 * Save current state to localStorage snapshot
 * @param data - The snapshot data to save
 */
export function saveSnapshot(data: SnapshotData): void {
  try {
    localStorage.setItem('levSnapshot', JSON.stringify(data));
    console.log('✅ [levStores] Snapshot saved successfully');
  } catch (e) {
    console.error('❌ [levStores] Failed to save snapshot:', e);
    // If quota exceeded, try to clear old snapshot and retry
    if (e instanceof DOMException && e.name === 'QuotaExceededError') {
      console.warn('⚠️ [levStores] localStorage quota exceeded, clearing old snapshot');
      clearSnapshot();
    }
  }
}

/**
 * Load snapshot from localStorage
 * @returns The snapshot data or null if not found/invalid
 */
export function loadSnapshot(): SnapshotData | null {
  try {
    const stored = localStorage.getItem('levSnapshot');
    if (!stored) {
      console.log('ℹ️ [levStores] No snapshot found in localStorage');
      return null;
    }

    const snapshot = JSON.parse(stored) as SnapshotData;

    // Validate version
    if (snapshot.version !== SNAPSHOT_VERSION) {
      console.warn(
        `⚠️ [levStores] Snapshot version mismatch (found: ${snapshot.version}, expected: ${SNAPSHOT_VERSION})`
      );
      clearSnapshot();
      return null;
    }

    console.log('✅ [levStores] Snapshot loaded successfully');
    return snapshot;
  } catch (e) {
    console.error('❌ [levStores] Failed to load snapshot:', e);
    clearSnapshot();
    return null;
  }
}

/**
 * Clear snapshot from localStorage
 */
export function clearSnapshot(): void {
  try {
    localStorage.removeItem('levSnapshot');
    console.log('✅ [levStores] Snapshot cleared');
  } catch (e) {
    console.error('❌ [levStores] Failed to clear snapshot:', e);
  }
}

/**
 * Get the current snapshot version
 * Used for testing and debugging
 */
export function getSnapshotVersion(): number {
  return SNAPSHOT_VERSION;
}
