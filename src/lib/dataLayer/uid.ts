/**
 * The name of a row that every holder of it agrees on: rule 1 of
 * docs/inprogress/PLAN_OWN_DATA_LAYER.md §3. A number is handed out by one database, so a
 * device that is offline has none to give; a `uid` is made where the row is made.
 *
 *  - a new row gets a UUIDv7, which sorts by the time it was made;
 *  - a row from before gets one worked out from its table and its number (UUIDv8), the same
 *    for whoever works it out. It can be read back, so no list of old rows is needed, and
 *    what was signed about `finiapruval:91` still names the same row.
 */
import { typeOf } from './space';

const hex = (n: bigint, digits: number) => n.toString(16).padStart(digits, '0');
const dashed = (h: string) => `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;

/** FNV-1a, 64 bits. There are some 140 tables; a test holds them apart. */
function hash(text: string): bigint {
  let h = 0xcbf29ce484222325n;
  for (let i = 0; i < text.length; i++) h = ((h ^ BigInt(text.charCodeAt(i))) * 0x100000001b3n) & 0xffffffffffffffffn;
  return h;
}

/** The uid of a row that was born with a number. */
export function uidOf(uid: string, id: number): string {
  if (!Number.isSafeInteger(id) || id < 0 || id >= 2 ** 48) throw new Error(`Not a row number: ${id}`);
  const h = hash(`1lev1/${typeOf(uid)}`);
  // 48 bits of the table, the version, 12 more, the variant, 2 more and 12 zeros, then the number.
  return dashed(hex(h >> 16n, 12) + '8' + hex((h >> 4n) & 0xfffn, 3) + hex(8n + ((h >> 2n) & 3n), 1) + '000' + hex(BigInt(id), 12));
}

/** The number inside such a uid; null when it is a new one, or another table's. */
export function numberIn(uid: string, rowUid: string): number | null {
  const id = parseInt(rowUid.slice(-12), 16);
  return Number.isSafeInteger(id) && uidOf(uid, id) === rowUid ? id : null;
}

/** A new row's uid. */
export function newUid(at = Date.now(), random = crypto.getRandomValues(new Uint8Array(10))): string {
  let r = 0n;
  for (const b of random) r = (r << 8n) | BigInt(b);
  return dashed(hex(BigInt(at), 12) + '7' + hex((r >> 62n) & 0xfffn, 3) + hex(8n + ((r >> 60n) & 3n), 1) + hex(r & 0xfffffffffffffffn, 15));
}
