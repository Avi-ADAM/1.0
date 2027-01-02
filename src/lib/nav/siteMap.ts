/**
 * The one map of the site (docs/inprogress/PLAN_TWO_SIDES.md): four sides, the rooms of
 * each, and the room every other page belongs to.
 *
 * The menu, the row of rooms above it, "all pages", the column of a wide screen and what is
 * marked as open all read it. A new page gets a row in `OWNERS`; without one `siteMap.test.ts`
 * fails. Names are in `nav.json`, which loads on every route: `nav.side.<id>`, `nav.room.<id>`,
 * `nav.page.<id>`, and `nav.also.<id>` for the older names a search should still find.
 *
 * Pure: no stores, no browser.
 */

export type SideId = 'home' | 'buy' | 'doing' | 'me';
export const SIDE_IDS: readonly SideId[] = ['home', 'buy', 'doing', 'me'];

/** The rooms of someone signed in. */
export type MemberRoom =
  | 'home' | 'lev' | 'chats'
  | 'wishes' | 'bought' | 'find'
  | 'rikmas' | 'missions' | 'acts' | 'timers' | 'sold' | 'chances'
  | 'profile' | 'month' | 'income' | 'settings';
/** The rooms of someone who is not (yet) a member: public pages only. */
export type GuestRoom =
  | 'front' | 'guide' | 'why' | 'faq'
  | 'gift' | 'ask' | 'plan'
  | 'openMissions' | 'suppliers' | 'grow'
  | 'signup' | 'login';
export type RoomId = MemberRoom | GuestRoom;

export interface Room {
  id: RoomId;
  side: SideId;
  href: string;
}
export interface Side {
  id: SideId;
  rooms: readonly Room[];
}

const room = <T extends RoomId>(side: SideId, id: T, href: string): Room & { id: T } => ({ id, side, href });

export const MEMBER_ROOMS: readonly (Room & { id: MemberRoom })[] = [
  room('home', 'home', '/hub'),
  room('home', 'lev', '/lev'),
  room('home', 'chats', '/forum'),
  room('buy', 'wishes', '/concierge'),
  room('buy', 'bought', '/deals?view=bought'),
  room('buy', 'find', '/gift'),
  room('doing', 'rikmas', '/moach'),
  room('doing', 'missions', '/me/offerings'),
  room('doing', 'acts', '/myacts'),
  room('doing', 'timers', '/timers'),
  room('doing', 'sold', '/deals?view=sold'),
  room('doing', 'chances', '/hub/opportunities'),
  room('me', 'profile', '/me'),
  room('me', 'month', '/me/calendar'),
  room('me', 'income', '/me/income'),
  room('me', 'settings', '/me/settings')
];

export const GUEST_ROOMS: readonly (Room & { id: GuestRoom })[] = [
  room('home', 'front', '/'),
  room('home', 'guide', '/guid'),
  room('home', 'why', '/why'),
  room('home', 'faq', '/faq'),
  room('buy', 'gift', '/gift'),
  room('buy', 'ask', '/wish/new'),
  room('buy', 'plan', '/plan/new'),
  room('doing', 'openMissions', '/availableMission'),
  room('doing', 'suppliers', '/join/supplier'),
  room('doing', 'grow', '/grow'),
  room('me', 'signup', '/signup'),
  room('me', 'login', '/login')
];

const sidesOf = (rooms: readonly Room[]): readonly Side[] =>
  SIDE_IDS.map((id) => ({ id, rooms: rooms.filter((r) => r.side === id) }));
const MEMBER_SIDES = sidesOf(MEMBER_ROOMS);
const GUEST_SIDES = sidesOf(GUEST_ROOMS);

/** The four sides, each with its rooms, as this reader has them. */
export const sidesFor = (member: boolean): readonly Side[] => (member ? MEMBER_SIDES : GUEST_SIDES);

const ROOM_SIDE = new Map<RoomId, SideId>([...MEMBER_ROOMS, ...GUEST_ROOMS].map((r) => [r.id, r.side]));
export const sideOfRoom = (id: RoomId): SideId => ROOM_SIDE.get(id)!;

/** Which side, and which of its rooms, a page belongs to. `room: null` = the side alone. */
export interface Place {
  side: SideId;
  room: RoomId | null;
}

/**
 * Who owns an address: the longest match wins, on whole segments. First the room of a
 * member, then of a guest (or a side alone, for a page that is none of its rooms).
 * `null` where the page is not for that reader.
 */
type Owner = readonly [path: string, member: MemberRoom | SideOnly | null, guest: GuestRoom | SideOnly | null];
type SideOnly = `@${SideId}`;

export const OWNERS: readonly Owner[] = [
  // Home
  ['/', '@home', 'front'],
  ['/hub', 'home', null],
  ['/lev', 'lev', null],
  ['/forum', 'chats', null],
  ['/chat', 'chats', '@home'],
  // Buying
  ['/concierge', 'wishes', null],
  ['/wish', 'wishes', 'ask'],
  ['/plan', 'wishes', 'plan'],
  ['/made-for-you', 'wishes', 'ask'],
  ['/ask-your-agent', 'wishes', 'ask'],
  ['/askwant', 'bought', null],
  ['/offer', 'bought', '@buy'],
  // A deal belongs to the side it is seen from, so its loader says (`navRoom`); this is the rest.
  ['/deals', 'bought', null],
  ['/deals/offers', 'sold', null],
  ['/deals/sales-center', 'sold', null],
  ['/sales-center', 'sold', null],
  ['/gift', 'find', 'gift'],
  ['/project', 'find', 'gift'],
  ['/r', 'find', 'gift'],
  ['/user', 'find', 'gift'],
  ['/preview', 'find', 'gift'],
  // Doing
  ['/moach', 'rikmas', null],
  ['/plugins', 'rikmas', '@doing'],
  ['/e', 'rikmas', '@doing'],
  ['/me/offerings', 'missions', null],
  ['/myacts', 'acts', null],
  ['/timers', 'timers', null],
  ['/newTimers', 'timers', null],
  ['/hub/opportunities', 'chances', null],
  ['/availableMission', 'chances', 'openMissions'],
  ['/availiableResorce', 'chances', 'openMissions'],
  ['/demand', 'chances', 'openMissions'],
  ['/maagad', 'chances', 'openMissions'],
  ['/growth', 'chances', null],
  ['/join', '@doing', '@doing'],
  ['/join/supplier', '@doing', 'suppliers'],
  ['/get-found-by-ai', '@doing', 'suppliers'],
  ['/shop', '@doing', 'suppliers'],
  ['/grow', '@doing', 'grow'],
  ['/freelance', '@doing', '@doing'],
  ['/flexible-work', '@doing', '@doing'],
  ['/no-boss', '@doing', '@doing'],
  ['/partnership', '@doing', '@doing'],
  ['/partner-not-contributing', '@doing', '@doing'],
  ['/split-profits', '@doing', '@doing'],
  ['/vision', '@doing', '@doing'],
  // Me
  ['/me', 'profile', null],
  ['/me/calendar', 'month', null],
  ['/me/income', 'income', null],
  ['/me/settings', 'settings', null],
  ['/content-notes', 'profile', null],
  ['/declaration', 'profile', '@me'],
  ['/assistant', 'rikmas', null],
  // About the site itself
  ['/guid', '@home', 'guide'],
  ['/why', '@home', 'why'],
  ['/faq', '@home', 'faq'],
  ['/about', '@home', '@home'],
  ['/broken-deal', '@home', 'why'],
  ['/its-yours', '@home', 'why'],
  ['/manifesto', '@home', 'why'],
  ['/solution', '@home', 'why'],
  ['/what-stays-with-you', '@home', 'why'],
  ['/give', '@home', '@home'],
  ['/uses', '@home', 'guide'],
  ['/structure', '@home', 'guide'],
  ['/consensus', '@home', 'guide'],
  ['/quorum', '@home', 'guide'],
  ['/mcp', '@home', '@home'],
  ['/mcp-connect', '@home', '@home'],
  ['/kir', '@home', '@home'],
  ['/download', '@home', '@home'],
  ['/support', '@home', '@home'],
  ['/privacy', '@home', '@home'],
  ['/terms', '@home', '@home'],
  ['/reports', '@home', null]
];

/**
 * Pages with no menu, or that are part of no side: signing in and up, the steps of joining,
 * full-screen shows, and pages that exist for the team alone.
 */
export const OUTSIDE: readonly string[] = [
  '/login', '/signup', '/confirm-email', '/hascama', '/site-login', '/onboard', '/exhibit', '/play',
  '/upload', '/migration-dashboard', '/negotiation', '/newfront', '/test-mastra-v2', '/testi'
];

const BY_LENGTH = [...OWNERS].sort((a, b) => b[0].length - a[0].length);
const isUnder = (path: string, owner: string) =>
  owner === '/' ? path === '/' : path === owner || path.startsWith(`${owner}/`);

/** The public home has an address per language: `/en`, `/ar`, … */
const HOME_PATH = /^\/(?:he|en|ar|ru|es|fr|zh|hi|ja)?\/?$/;

/** `/hub/` → `/hub`; a language's own home → `/`. */
export function plainPath(path: string | null | undefined): string {
  const p = (path || '/').split(/[?#]/)[0];
  if (HOME_PATH.test(p)) return '/';
  return p.length > 1 && p.endsWith('/') ? p.slice(0, -1) : p;
}

/** The two rooms that share one address are told apart by `?view=`. */
const dealsView = (search: string): MemberRoom | null => {
  const view = new URLSearchParams(search).get('view');
  return view === 'sold' ? 'sold' : view === 'bought' ? 'bought' : null;
};

/**
 * Where this page is on the map, or null for a page of no side.
 *
 * @param said the page's own answer (`navRoom` from its loader) where the address cannot tell:
 *   the same deal is a purchase to one reader and a sale to another.
 */
export function placeOf(
  path: string,
  { member, search = '', said = null }: { member: boolean; search?: string; said?: RoomId | null }
): Place | null {
  const at = plainPath(path);
  if (said && ROOM_SIDE.has(said)) return { side: sideOfRoom(said), room: said };
  const owner = BY_LENGTH.find(([p]) => isUnder(at, p));
  if (!owner) return null;
  let own = member ? owner[1] : owner[2];
  if (!own) return null;
  if (member && at === '/deals') own = dealsView(search) ?? own;
  if (own.startsWith('@')) return { side: own.slice(1) as SideId, room: null };
  return { side: sideOfRoom(own as RoomId), room: own as RoomId };
}

/** A page with an address of its own that is not a room: found by search, or in "more about the site". */
export interface Page {
  id: string;
  href: string;
  who: 'all' | 'member' | 'guest';
  /** The shelf it stands on in "all pages": a view inside a room, or about the site. */
  shelf: 'view' | 'about';
  /** Opens another site. */
  out?: boolean;
}

export const PAGES: readonly Page[] = [
  { id: 'newWish', href: '/concierge/new', who: 'member', shelf: 'view' },
  { id: 'offers', href: '/deals/offers', who: 'member', shelf: 'view' },
  { id: 'myProducts', href: '/deals/sales-center', who: 'member', shelf: 'view' },
  { id: 'foundRikmas', href: '/project', who: 'all', shelf: 'view' },
  { id: 'foundMissions', href: '/availableMission', who: 'member', shelf: 'view' },
  { id: 'foundResources', href: '/availiableResorce', who: 'all', shelf: 'view' },
  { id: 'demandMap', href: '/demand', who: 'all', shelf: 'view' },
  { id: 'myRequests', href: '/lev?focus=myapp', who: 'member', shelf: 'view' },
  { id: 'shifts', href: '/me/calendar?show=shifts', who: 'member', shelf: 'view' },
  { id: 'aiKey', href: '/me/settings/ai', who: 'member', shelf: 'view' },
  { id: 'agentKeys', href: '/me/settings/mcp', who: 'member', shelf: 'view' },
  { id: 'security', href: '/me/settings/security', who: 'member', shelf: 'view' },
  { id: 'plugins', href: '/plugins', who: 'all', shelf: 'view' },
  { id: 'agentChat', href: '/chat', who: 'all', shelf: 'view' },
  { id: 'guide', href: '/guid', who: 'member', shelf: 'about' },
  { id: 'howto', href: '/guid/how', who: 'all', shelf: 'about' },
  { id: 'why', href: '/why', who: 'member', shelf: 'about' },
  { id: 'faq', href: '/faq', who: 'member', shelf: 'about' },
  { id: 'structure', href: '/structure', who: 'all', shelf: 'about' },
  { id: 'consensus', href: '/consensus', who: 'all', shelf: 'about' },
  { id: 'quorum', href: '/quorum', who: 'all', shelf: 'about' },
  { id: 'grow', href: '/grow', who: 'member', shelf: 'about' },
  { id: 'connectAgent', href: '/mcp-connect', who: 'all', shelf: 'about' },
  { id: 'app', href: '/download', who: 'all', shelf: 'about' },
  { id: 'about', href: '/about', who: 'all', shelf: 'about' },
  { id: 'support', href: '/support', who: 'all', shelf: 'about' },
  { id: 'privacy', href: '/privacy', who: 'all', shelf: 'about' },
  { id: 'terms', href: '/terms', who: 'all', shelf: 'about' }
];

export const pagesFor = (member: boolean, shelf?: Page['shelf']): Page[] =>
  PAGES.filter((p) => (p.who === 'all' || p.who === (member ? 'member' : 'guest')) && (!shelf || p.shelf === shelf));

/** The name of a room or a page, as a translation key. */
export const roomKey = (id: RoomId) => `nav.room.${id}`;
export const sideKey = (id: SideId) => `nav.side.${id}`;
export const pageKey = (id: string) => `nav.page.${id}`;

/** Lower-cased and without Hebrew or Arabic marks, so a search finds a name however it is typed. */
const plain = (s: string) =>
  s.normalize('NFKD').replace(/\p{M}/gu, '').replace(/["'׳״`´’]/g, '').toLowerCase().trim();

/**
 * What a search finds, best first: names that start with the words, then names that hold
 * them, then a match in the older names (`also`). Every word of the query has to be there.
 */
export function findPages<T extends { name: string; also?: string }>(query: string, items: readonly T[]): T[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const score = (it: T) => {
    const name = plain(it.name);
    if (words.every((w) => name.includes(w))) return name.startsWith(words[0]) ? 0 : 1;
    const all = `${name} ${plain(it.also ?? '')}`;
    return words.every((w) => all.includes(w)) ? 2 : 9;
  };
  return items
    .map((it, at) => ({ it, at, s: score(it) }))
    .filter((x) => x.s < 9)
    .sort((a, b) => a.s - b.s || a.at - b.at)
    .map((x) => x.it);
}
