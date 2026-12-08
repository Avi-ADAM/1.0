/**
 * The signed rikma bundle (G2, docs/inprogress/PLAN_DISTRIBUTED_EXECUTION.md track G).
 *
 * One JSON object holding what every member of a rikma sees on its pages:
 * its details, its members (names and pictures — never an email or a
 * language), open and running missions, resources, standing votes, products,
 * sales and open splits. The platform signs it with an Ed25519 key, the
 * member's device keeps it, and any member's device can hand it to another
 * member (G3) — the receiver trusts the signature, not the courier.
 *
 * Pure: building the body, the bytes that are signed, and verifying. The
 * server side (key, endpoint) is `$lib/server/rikmaBundle`; the device side
 * (storage, refresh, peers) lives beside this file.
 */

import { canonicalBytes, type JsonValue } from '$lib/crypto/canonical';
import { b64urlDecode, b64urlEncode } from '$lib/crypto/b64';
import { ed25519KeyStatus, ed25519SigStatus } from '$lib/crypto/ed25519Strict';

export const BUNDLE_V = 1;
export const BUNDLE_KIND = 'rikma-bundle';
/** Larger than any rikma's bundle today by two orders; a peer cannot make us hold more. */
export const BUNDLE_MAX_BYTES = 2 * 1024 * 1024;
/** A bundle "from the future" beyond clock skew is refused. */
export const BUNDLE_FUTURE_SKEW_MS = 5 * 60_000;
/** The device asks the server for a new one at most this often per rikma. */
export const BUNDLE_REFRESH_MS = 10 * 60_000;
/** As a proof of membership (a room ticket while Strapi is down) a bundle counts this long. */
export const BUNDLE_TICKET_MAX_AGE_MS = 7 * 24 * 60 * 60_000;
/** Long free text is cut here — the bundle is for finding your way, not an archive. */
export const BUNDLE_TEXT_MAX = 1200;

/** kid → raw Ed25519 public key, base64url. */
export type BundleKeyring = Record<string, string>;

export interface BundleMember {
  id: string;
  username: string | null;
  nameLatin: string | null;
  nameArabic: string | null;
  nameCyrillic: string | null;
  nameHebrew: string | null;
  pic: string | null;
}

export interface BundleBody {
  project: {
    name: string | null;
    description: string | null;
    currencyCode: string | null;
    restime: string | null;
    pic: string | null;
  };
  members: BundleMember[];
  openMissions: { id: string; name: string | null; descrip: string | null; hours: number | null; perhour: number | null }[];
  running: {
    id: string;
    name: string | null;
    holder: string | null;
    hoursAssigned: number | null;
    hoursDone: number | null;
    perhour: number | null;
    recurring: boolean;
  }[];
  openResources: { id: string; name: string | null; descrip: string | null; price: number | null; kindOf: string | null }[];
  pendingMissions: { id: string; name: string | null; hours: number | null; perhour: number | null }[];
  pendingResources: { id: string; name: string | null; price: number | null; kindOf: string | null }[];
  products: { id: string; name: string | null; price: number | null }[];
  sales: { id: string; amount: number | null; date: string | null; product: string | null; holder: string | null; holderStatus: string | null }[];
  finished: { id: string; name: string | null; total: number | null; user: string | null }[];
  splits: { id: string; name: string | null; parts: { from: string | null; to: string | null; amount: number | null; confirmed: boolean }[] }[];
}

export interface RikmaBundle {
  v: 1;
  kind: typeof BUNDLE_KIND;
  projectId: string;
  /** ms since epoch, the server's clock when it signed. */
  issuedAt: number;
  kid: string;
  body: BundleBody;
  /** Ed25519 over `bundleSigningBytes`, base64url, unpadded. */
  sig: string;
}

// ── building the body ────────────────────────────────────────────────────────

const list = (v: any): any[] => (Array.isArray(v?.data) ? v.data : []);
const attrs = (v: any): any => v?.attributes ?? {};
const idOf = (v: any): string | null => (v?.data?.id != null ? String(v.data.id) : null);
const str = (v: unknown, max = BUNDLE_TEXT_MAX): string | null => {
  if (v == null) return null;
  const s = typeof v === 'string' ? v : typeof v === 'number' || typeof v === 'boolean' ? String(v) : null;
  if (s == null) return null;
  return s.length > max ? s.slice(0, max) : s;
};
const ENTITIES: Record<string, string> = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'" };
/**
 * Rich text (descriptions are stored as HTML) as plain text: block ends become
 * line breaks, tags go, the common entities are decoded. The bundle is shown
 * as text and never as markup, so nothing here needs to be safe HTML.
 */
export function plainText(v: unknown, max = BUNDLE_TEXT_MAX): string | null {
  const s = str(v, Number.MAX_SAFE_INTEGER);
  if (s == null) return null;
  const text = s
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|li|h[1-6])\s*>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(nbsp|amp|lt|gt|quot|apos|#39);/g, (_, e: string) => ENTITIES[e])
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (!text) return null;
  return text.length > max ? text.slice(0, max) : text;
}
const num = (v: unknown): number | null => {
  if (v == null || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};
const picOf = (v: any): string | null => str(v?.data?.attributes?.url, 500);
const nameOfLookup = (v: any): string | null => {
  const a = v?.data?.attributes;
  return a ? str(a.name ?? a.missionName, 200) : null;
};

/**
 * Project the three reads the rikma pages already make
 * (`getProjectBaseInfoWithAuth`, `getProjectMissions`, `getProjectFinancials`
 * → their `project.data.attributes`) onto the bundle's shape. A field that is
 * not listed here is not in the bundle — the list is the privacy decision.
 */
export function buildBundleBody(base: any, missions: any, financials: any): BundleBody {
  const b = base ?? {};
  const m = missions ?? {};
  const f = financials ?? {};
  return {
    project: {
      name: str(b.projectName, 200),
      description: plainText(b.publicDescription ?? b.descripFor),
      currencyCode: str(b.currencyCode, 8),
      restime: str(b.restime, 40),
      pic: picOf(b.profilePic)
    },
    members: list(b.user_1s).map((u) => {
      const a = attrs(u);
      return {
        id: String(u.id),
        username: str(a.username, 120),
        nameLatin: str(a.nameLatin, 120),
        nameArabic: str(a.nameArabic, 120),
        nameCyrillic: str(a.nameCyrillic, 120),
        nameHebrew: str(a.nameHebrew, 120),
        pic: picOf(a.profilePic)
      };
    }),
    openMissions: list(m.open_missions).map((o) => {
      const a = attrs(o);
      return { id: String(o.id), name: str(a.name, 200), descrip: plainText(a.descrip), hours: num(a.noofhours), perhour: num(a.perhour) };
    }),
    running: list(m.mesimabetahaliches).map((r) => {
      const a = attrs(r);
      return {
        id: String(r.id),
        name: str(a.name, 200),
        holder: idOf(a.users_permissions_user),
        hoursAssigned: num(a.hoursassinged),
        hoursDone: num(a.howmanyhoursalready),
        perhour: num(a.perhour),
        recurring: a.iskvua === true
      };
    }),
    openResources: list(m.open_mashaabims).map((o) => {
      const a = attrs(o);
      return { id: String(o.id), name: str(a.name, 200), descrip: plainText(a.descrip), price: num(a.price), kindOf: str(a.kindOf, 40) };
    }),
    pendingMissions: list(m.pendms).map((p) => {
      const a = attrs(p);
      return { id: String(p.id), name: str(a.name, 200), hours: num(a.noofhours), perhour: num(a.perhour) };
    }),
    pendingResources: list(m.pmashes).map((p) => {
      const a = attrs(p);
      return { id: String(p.id), name: str(a.name, 200), price: num(a.price), kindOf: str(a.kindOf, 40) };
    }),
    products: list(f.matanotofs).map((p) => {
      const a = attrs(p);
      return { id: String(p.id), name: str(a.name, 200), price: num(a.price) };
    }),
    sales: list(f.sales).map((s) => {
      const a = attrs(s);
      return {
        id: String(s.id),
        amount: num(a.in),
        date: str(a.date, 40),
        product: nameOfLookup(a.matanot),
        holder: idOf(a.users_permissions_user),
        holderStatus: str(a.holderStatus, 20)
      };
    }),
    finished: list(f.finnished_missions).map((x) => {
      const a = attrs(x);
      return { id: String(x.id), name: str(a.missionName, 200), total: num(a.total), user: idOf(a.users_permissions_user) };
    }),
    splits: list(f.tosplits).map((t) => {
      const a = attrs(t);
      return {
        id: String(t.id),
        name: str(a.name, 200),
        parts: list(a.halukas).map((h) => {
          const ha = attrs(h);
          return { from: idOf(ha.usersend), to: idOf(ha.userrecive), amount: num(ha.amount), confirmed: ha.confirmed === true };
        })
      };
    })
  };
}

// ── signing and verifying ────────────────────────────────────────────────────

/** Exactly what is signed: everything except `sig`, canonical JSON (SPEC_CONSENT_FORMAT §2). */
export function bundleSigningBytes(b: Omit<RikmaBundle, 'sig'>): Uint8Array<ArrayBuffer> {
  return canonicalBytes({
    v: b.v,
    kind: b.kind,
    projectId: b.projectId,
    issuedAt: b.issuedAt,
    kid: b.kid,
    body: b.body as unknown as JsonValue
  });
}

export type BundleVerdict = { ok: true; bundle: RikmaBundle } | { ok: false; reason: string };

/**
 * Is this a bundle the platform signed, for this rikma? Never throws. Checks
 * the shape, the clock, that the key is one this device was given by the
 * server itself, the key and signature are canonical Ed25519 (the same strict
 * rules every signed object here follows), and the signature.
 */
export async function verifyRikmaBundle(
  input: unknown,
  keyring: BundleKeyring,
  opts: { projectId?: string; now?: number } = {}
): Promise<BundleVerdict> {
  const b = input as RikmaBundle;
  if (!b || typeof b !== 'object') return { ok: false, reason: 'shape' };
  if (b.v !== BUNDLE_V || b.kind !== BUNDLE_KIND) return { ok: false, reason: 'version' };
  if (typeof b.projectId !== 'string' || !/^\d{1,12}$/.test(b.projectId)) return { ok: false, reason: 'shape' };
  if (opts.projectId != null && b.projectId !== String(opts.projectId)) return { ok: false, reason: 'other-rikma' };
  if (!Number.isSafeInteger(b.issuedAt) || b.issuedAt <= 0) return { ok: false, reason: 'shape' };
  if (b.issuedAt > (opts.now ?? Date.now()) + BUNDLE_FUTURE_SKEW_MS) return { ok: false, reason: 'future' };
  if (!b.body || typeof b.body !== 'object' || typeof b.sig !== 'string' || typeof b.kid !== 'string') {
    return { ok: false, reason: 'shape' };
  }
  const pubB64 = Object.prototype.hasOwnProperty.call(keyring, b.kid) ? keyring[b.kid] : null;
  if (!pubB64) return { ok: false, reason: 'unknown-key' };

  let raw: Uint8Array<ArrayBuffer>;
  let sig: Uint8Array<ArrayBuffer>;
  try {
    raw = b64urlDecode(pubB64);
    sig = b64urlDecode(b.sig);
  } catch {
    return { ok: false, reason: 'encoding' };
  }
  if (b64urlEncode(sig) !== b.sig) return { ok: false, reason: 'encoding' };
  if (raw.length !== 32 || ed25519KeyStatus(raw) !== 'ok') return { ok: false, reason: 'weak-key' };
  if (ed25519SigStatus(sig) !== 'ok') return { ok: false, reason: 'bad-signature' };

  let bytes: Uint8Array<ArrayBuffer>;
  try {
    bytes = bundleSigningBytes(b);
  } catch {
    return { ok: false, reason: 'non-canonical' };
  }
  try {
    const key = await crypto.subtle.importKey('raw', raw, { name: 'Ed25519' }, false, ['verify']);
    const ok = await crypto.subtle.verify({ name: 'Ed25519' }, key, sig, bytes);
    return ok ? { ok: true, bundle: b } : { ok: false, reason: 'bad-signature' };
  } catch {
    return { ok: false, reason: 'no-ed25519' };
  }
}

/** The newer of two verified bundles (by the server's own clock). */
export function newerBundle(a: RikmaBundle | null, b: RikmaBundle | null): RikmaBundle | null {
  if (!a) return b;
  if (!b) return a;
  return b.issuedAt > a.issuedAt ? b : a;
}

/**
 * The name a rikma's bundle goes by in the P2P room (G3). The room speaks in
 * sha256 hashes — a file is asked for by its content hash — and a bundle has
 * no fixed content, so it is asked for by this fixed address instead and
 * checked by its signature, not its hash.
 */
export async function bundleAddress(projectId: string): Promise<string> {
  const bytes = new TextEncoder().encode(`1lev1/rikma-bundle/v1/${projectId}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (x) => x.toString(16).padStart(2, '0')).join('');
}

/** Bytes of a bundle as it travels and is stored. */
export function encodeBundle(b: RikmaBundle): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(JSON.stringify(b)) as Uint8Array<ArrayBuffer>;
}

/** Parse bytes a peer sent. null on anything that is not JSON within the cap. */
export function decodeBundle(bytes: Uint8Array): unknown {
  if (bytes.byteLength > BUNDLE_MAX_BYTES) return null;
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return null;
  }
}
