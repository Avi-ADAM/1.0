/**
 * What the site's menu remembers between pages (docs/inprogress/PLAN_TWO_SIDES.md §4.2–4.3).
 *
 * One module for the whole app, and only the browser writes to it: on the server it is shared
 * by every request, so nothing here may be set while a page renders.
 *
 * Kept on this device alone: the last place on each side (for this visit) and the last pages
 * opened. Both by reader, and both gone once nobody is signed in.
 */
import { browser } from '$app/env';
import { pushState, replaceState } from '$app/navigation';
import { page } from '$app/state';
import type { QuickCreateProject } from '$lib/quick-create/actions';
import {
  GUEST_ROOMS, MEMBER_ROOMS, PAGES, placeOf, plainPath, type Place, type RoomId, type SideId
} from './siteMap';

export type Sheet = 'plus' | 'all';
export interface Recent {
  href: string;
  name: string;
}

const LAST = 'navLast';
const RECENT = 'navRecent:';
const RECENT_MAX = 6;
const RIKMAS_FRESH_MS = 60_000;

/** A page to come back to: not a form that may already have been sent. */
const isForm = (url: URL) =>
  /\/new$/.test(plainPath(url.pathname)) || ['action', 'new', 'together'].some((k) => url.searchParams.has(k));

/** Addresses the menu itself names, so "recent" has no reason to repeat them. */
const NAMED = new Set([...MEMBER_ROOMS, ...GUEST_ROOMS, ...PAGES].map((p) => plainPath(p.href)));

/** What a page is called: its title without the site's name and the page type that follow it. */
export const shortTitle = (title: string) => title.split(/\s+[·|]\s+/)[0].trim().slice(0, 60);

function read<T>(store: 'localStorage' | 'sessionStorage', key: string, fallback: T): T {
  if (!browser) return fallback;
  try {
    return (JSON.parse(window[store].getItem(key) ?? 'null') as T) ?? fallback;
  } catch {
    return fallback; // storage is closed, or holds something else: start afresh
  }
}
function write(store: 'localStorage' | 'sessionStorage', key: string, value: unknown) {
  try {
    window[store].setItem(key, JSON.stringify(value));
  } catch {
    // private browsing: it lasts until the page closes
  }
}
/** Signed out: what the last member opened does not stay for whoever comes next. */
function forgetMembers() {
  try {
    for (const key of Object.keys(window.localStorage))
      if (key.startsWith(RECENT)) window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(LAST);
  } catch {
    // nothing was kept
  }
}

class SiteNavState {
  /** The row of rooms is out of the way while a page is read downwards. */
  rowAway = $state(false);
  /** How many things wait for the member, once a page that knows has said so. */
  waiting = $state<number | null>(null);
  last = $state<Partial<Record<SideId, string>>>({});
  recent = $state<Recent[]>([]);
  rikmas = $state<QuickCreateProject[] | null>(null);
  rikmasFailed = $state(false);

  /** By what the next page was reached, for the one usage event. */
  how: string | null = null;
  /** What had the focus when a sheet opened, to hand it back. */
  opener: HTMLElement | null = null;

  #who = '';
  #readAt = 0;
  #reading: Promise<void> | null = null;

  /** A sheet is an entry in the history, so the phone's back button closes it. */
  get open(): Sheet | null {
    return page.state.nav ?? null;
  }

  show(sheet: Sheet) {
    this.rowAway = false;
    if (this.open) replaceState('', { ...page.state, nav: sheet });
    else {
      this.opener = document.activeElement as HTMLElement | null;
      pushState('', { ...page.state, nav: sheet });
    }
    if (this.#who !== 'guest') void this.loadRikmas();
  }
  close() {
    if (this.open) history.back();
  }
  toggle(sheet: Sheet) {
    if (this.open === sheet) this.close();
    else this.show(sheet);
  }

  /** Whose memory this is. Called on every page, cheap when nothing changed. */
  reader(uid: string | number | false | null | undefined) {
    const who = uid ? String(uid) : 'guest';
    if (who === this.#who) return;
    if (this.#who) this.waiting = null; // the page may have said before the menu woke up
    this.#who = who;
    if (who === 'guest') forgetMembers();
    const last = read<{ who?: string; at?: Partial<Record<SideId, string>> }>('sessionStorage', LAST, {});
    this.last = last.who === who ? (last.at ?? {}) : {};
    const recent = read<Recent[]>('localStorage', RECENT + who, []);
    this.recent = Array.isArray(recent) ? recent.filter((r) => r?.href && r?.name) : [];
    this.rikmas = null;
    this.#readAt = 0;
  }

  /** A page was opened: its side comes back to it. One that failed is forgotten. */
  visited(url: URL, place: Place | null, failed = false) {
    const at = url.pathname + url.search;
    const last = { ...this.last };
    if (failed) {
      for (const id of Object.keys(last) as SideId[]) if (last[id] === at) delete last[id];
    } else if (place?.room && !isForm(url)) last[place.side] = at;
    else return;
    this.last = last;
    write('sessionStorage', LAST, { who: this.#who, at: last });
  }

  /** Its name is known only after the page has set its title. */
  opened(url: URL, title: string) {
    const name = shortTitle(title);
    const href = plainPath(url.pathname);
    if (!name || NAMED.has(href) || isForm(url)) return;
    this.recent = [{ href, name }, ...this.recent.filter((r) => r.href !== href && r.name !== name)].slice(0, RECENT_MAX);
    write('localStorage', RECENT + this.#who, this.recent);
  }

  /** The member's rikmas by name: read when a sheet opens, and kept for a minute. */
  loadRikmas(): Promise<void> {
    if (this.#reading) return this.#reading;
    if (this.rikmas && Date.now() - this.#readAt < RIKMAS_FRESH_MS) return Promise.resolve();
    const who = this.#who;
    this.rikmasFailed = false;
    this.#reading = fetch('/api/quick-create/projects', { headers: { Accept: 'application/json' } })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as { projects?: QuickCreateProject[] };
        if (who !== this.#who) return;
        this.rikmas = Array.isArray(body.projects) ? body.projects : [];
        this.#readAt = Date.now();
      })
      .catch(() => {
        this.rikmasFailed = true;
      })
      .finally(() => {
        this.#reading = null;
      });
    return this.#reading;
  }
}

export const nav = new SiteNavState();

/**
 * The side a deal belongs to depends on who looks at it, so its loader says. Until it has,
 * a tap on a deal leaves the mark where it is instead of guessing.
 */
const ASKS_ITS_PAGE = /^\/deals\/(?!offers|sales-center)[^/]+/;

/** Where the menu should be marked: the page being opened if its place is known, else this one. */
export function placeNow(member: boolean, going: URL | null | undefined): Place | null {
  if (going && going.origin === page.url.origin && !ASKS_ITS_PAGE.test(going.pathname)) {
    const to = placeOf(going.pathname, { member, search: going.search });
    if (to) return to;
  }
  return placeOf(page.url.pathname, {
    member,
    search: page.url.search,
    said: (page.data.navRoom as RoomId | undefined) ?? null
  });
}
