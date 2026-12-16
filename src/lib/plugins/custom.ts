/**
 * A rikma's own tool, as a member typed it → a manifest that may be stored.
 *
 * Checked when it is proposed and again when it is applied: a Decision row is
 * JSON somebody once wrote.
 */
import { PLUGIN_DOORS, type CustomPlugin, type PluginDoor } from './types';

export const MAX_CUSTOM_TOOLS = 20;
const MAX_NAME = 60;
const MAX_DESCRIPTION = 200;
const MAX_URL = 1000;

/** Custom keys never meet a built-in one, now or later. */
export const CUSTOM_KEY = /^c-[a-z0-9]{6,20}$/;

export function newCustomKey(random: () => number = Math.random): string {
  let s = '';
  while (s.length < 10) s += Math.floor(random() * 36).toString(36);
  return `c-${s}`;
}

/**
 * An https address outside this site, or null. Our own pages never go in the
 * frame: a page of the site inside a member-made tool would look like the site
 * asking.
 */
export function customPageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length > MAX_URL) return null;
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.username || u.password) return null;
  const host = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!host.includes('.') || host === '1lev1.com' || host.endsWith('.1lev1.com')) return null;
  return u.toString();
}

const line = (v: unknown, max: number): string =>
  (typeof v === 'string' ? v : '').replace(/\s+/g, ' ').trim().slice(0, max);

export function normalizeCustom(raw: unknown): CustomPlugin | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const name = line(r.name, MAX_NAME);
  const page = customPageUrl(r.page);
  if (typeof r.key !== 'string' || !CUSTOM_KEY.test(r.key) || !name || !page) return null;
  const door = (PLUGIN_DOORS as readonly unknown[]).includes(r.door) ? (r.door as PluginDoor) : null;
  return { kind: 'custom', key: r.key, name, description: line(r.description, MAX_DESCRIPTION), page, door };
}
