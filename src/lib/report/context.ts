/**
 * The shape of what an error report carries, and the one place that decides what is in it.
 *
 * `cleanContext` takes anything and returns only what is named here, each part bounded and
 * cleaned. The browser shows its output before sending, so what a person read is what is
 * sent; the server runs it again on what it received.
 */
import { frameOf, pathPattern, scrub } from './scrub.js';

/** `ago`: how many seconds before the report was opened. */
export type TrailEvent =
  | { ago: number; kind: 'page'; route: string; ids?: Record<string, string> }
  | {
      ago: number;
      kind: 'call';
      method: string;
      path: string;
      /** 0: it never got an answer. */
      status: number;
      ms: number;
      /** The action or the query that ran. */
      op?: string;
      /** Names of what was sent and what kind of thing each was. Never the value. */
      fields?: Record<string, string>;
      code?: string;
      why?: string[];
      reqId?: string;
    }
  | { ago: number; kind: 'error'; name: string; text: string; at?: string[] }
  | { ago: number; kind: 'console'; text: string };

export type ReportContext = {
  v: 1;
  page: { route: string; ids?: Record<string, string> };
  env: Record<string, string>;
  events: TrailEvent[];
};

export const MAX_EVENTS = 50;
/** Longer than any honest context: 50 events of a few hundred characters. */
export const MAX_CONTEXT_CHARS = 40_000;

const NAME = /^[A-Za-z_$][\w.$-]{0,59}$/;
const REQ_ID = /^[\w.:-]{8,120}$/;
const KINDS = /^(?:missing|text|number|yes\/no|object|list\(\d{1,6}\))$/;
const ENV_KEYS = ['browser', 'screen', 'lang', 'theme', 'online', 'build', 'app'] as const;

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const int = (v: unknown, max: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), max) : 0;
};
const name = (v: unknown) => (typeof v === 'string' && NAME.test(v) ? v : undefined);

function ids(v: unknown): Record<string, string> | undefined {
  const out: Record<string, string> = {};
  for (const [k, id] of Object.entries(obj(v)).slice(0, 6))
    if (NAME.test(k) && /^\d{1,7}$/.test(String(id))) out[k] = String(id);
  return Object.keys(out).length ? out : undefined;
}

/** A route's own pattern (`/(reg)/moach/[projectId]`), or an address made into one. */
const route = (v: unknown) => pathPattern(typeof v === 'string' && v ? v : '/');

function fields(v: unknown): Record<string, string> | undefined {
  const out: Record<string, string> = {};
  for (const [k, kind] of Object.entries(obj(v)).slice(0, 40))
    if (NAME.test(k) && KINDS.test(String(kind))) out[k] = String(kind);
  return Object.keys(out).length ? out : undefined;
}

/** Drops what is undefined, so what is shown is exactly what is stored. */
const only = <T extends object>(o: T): T =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

function event(v: unknown): TrailEvent | null {
  const e = obj(v);
  const ago = int(e.ago, 3600);
  switch (e.kind) {
    case 'page':
      return only({ ago, kind: 'page', route: route(e.route), ids: ids(e.ids) });
    case 'call': {
      const why = Array.isArray(e.why) ? e.why.slice(0, 10).map((w) => scrub(w, 160)).filter(Boolean) : [];
      return only({
        ago,
        kind: 'call',
        method: /^[A-Z]{3,7}$/.test(String(e.method)) ? String(e.method) : 'GET',
        path: pathPattern(e.path),
        status: int(e.status, 999),
        ms: int(e.ms, 3_600_000),
        op: name(e.op) ?? (typeof e.op === 'string' && /^\d{1,4}[A-Za-z]\w{0,55}$/.test(e.op) ? e.op : undefined),
        fields: fields(e.fields),
        code: name(e.code),
        why: why.length ? why : undefined,
        reqId: typeof e.reqId === 'string' && REQ_ID.test(e.reqId) ? e.reqId : undefined
      });
    }
    case 'error': {
      const at = Array.isArray(e.at) ? e.at.slice(0, 5).map(frameOf).filter(Boolean) : [];
      return only({ ago, kind: 'error', name: name(e.name) ?? 'Error', text: scrub(e.text, 300), at: at.length ? at : undefined });
    }
    case 'console': {
      const text = scrub(e.text, 200);
      return text ? { ago, kind: 'console', text } : null;
    }
    default:
      return null;
  }
}

export function cleanContext(input: unknown): ReportContext | null {
  const c = obj(input);
  if (!Array.isArray(c.events) && !c.page) return null;
  const env: Record<string, string> = {};
  const given = obj(c.env);
  for (const key of ENV_KEYS) {
    const v = given[key];
    // The browser's own description is versions and names; it goes as it is, in ASCII.
    if (typeof v === 'string' && v) env[key] = v.replace(/[^\x20-\x7E]/g, '').replace(/\S+@\S+/g, '').slice(0, key === 'browser' ? 250 : 60);
  }
  const page = obj(c.page);
  return {
    v: 1,
    page: only({ route: route(page.route), ids: ids(page.ids) }),
    env,
    events: (Array.isArray(c.events) ? c.events : [])
      .slice(-MAX_EVENTS)
      .map(event)
      .filter((e): e is TrailEvent => e !== null)
  };
}

/** The server's lines are found by these. */
export function requestIds(context: ReportContext | null): string[] {
  const found = (context?.events ?? []).flatMap((e) => (e.kind === 'call' && e.reqId ? [e.reqId] : []));
  return [...new Set(found)].slice(-MAX_EVENTS);
}

/** One event as one line, for the person before sending and for whoever handles it. */
export function describeEvent(e: TrailEvent): string {
  switch (e.kind) {
    case 'page':
      return `→ ${e.route}${e.ids ? ` ${Object.entries(e.ids).map(([k, v]) => `${k}=${v}`).join(' ')}` : ''}`;
    case 'call': {
      const sent = e.fields ? ` {${Object.entries(e.fields).map(([k, v]) => `${k}: ${v}`).join(', ')}}` : '';
      const failed = [e.code, ...(e.why ?? [])].filter(Boolean).join(' · ');
      return `${e.method} ${e.path}${e.op ? ` ${e.op}` : ''}${sent} → ${e.status || '✕'} ${e.ms}ms${failed ? ` · ${failed}` : ''}`;
    }
    case 'error':
      return `✕ ${e.name}: ${e.text}${e.at ? ` (${e.at.join(', ')})` : ''}`;
    case 'console':
      return `! ${e.text}`;
  }
}

/** What to call a report whose sender wrote nothing: the last thing that failed. */
export function headline(context: ReportContext | null): string {
  const failed = [...(context?.events ?? [])]
    .reverse()
    .find((e) => e.kind === 'error' || (e.kind === 'call' && (e.status === 0 || e.status >= 400)));
  if (!failed) return context ? context.page.route : '';
  if (failed.kind === 'error') return `${failed.name}: ${failed.text}`.slice(0, 160);
  if (failed.kind !== 'call') return '';
  return [`${failed.op ?? failed.path} ${failed.status || ''}`.trim(), failed.code, failed.why?.[0]].filter(Boolean).join(' · ').slice(0, 160);
}
