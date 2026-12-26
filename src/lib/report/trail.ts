/**
 * What happened on this page in the last ten minutes, in case someone reports an error
 * (docs/inprogress/PLAN_REPORTS.md §4.2).
 *
 * In this tab's memory only: it is not written to the device, and nothing leaves until a
 * person presses send, having been able to read it. It holds the names and the kinds of what
 * was sent, never the values, and none of `console.log`, where actions print what people wrote.
 */
import { version } from '$app/env';
import { cleanContext, MAX_EVENTS, type ReportContext } from './context.js';
import { framesOf } from './scrub.js';

/** As it happened; it gets its final shape in `cleanContext`. */
type Kept = { kind: string; time: number } & Record<string, unknown>;

const KEEP_MS = 10 * 60_000;
/** A body longer than this is an upload, not a form. */
const MAX_BODY = 50_000;

let kept: Kept[] = [];
let here: { route: string; ids?: Record<string, string> } = { route: '/' };
let watching = false;

function keep(e: { kind: string } & Record<string, unknown>): void {
  kept.push({ ...e, time: Date.now() });
  if (kept.length > MAX_EVENTS) kept = kept.slice(-MAX_EVENTS);
}

/** `name: missing` is the whole story of most refusals, and says nothing of what was written. */
export function kindOf(v: unknown): string {
  if (v === undefined || v === null || v === '') return 'missing';
  if (Array.isArray(v)) return `list(${v.length})`;
  if (typeof v === 'string') return 'text';
  if (typeof v === 'number' || typeof v === 'bigint') return 'number';
  if (typeof v === 'boolean') return 'yes/no';
  return 'object';
}

const kinds = (v: unknown): Record<string, string> | undefined =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, kindOf(x)]))
    : undefined;

type Call = { kind: 'call' } & Record<string, unknown>;

/** What a call to our own server was for, or null for one that is not kept. */
export function readCall(input: unknown, init: RequestInit | undefined, origin: string): Call | null {
  const isRequest = typeof Request !== 'undefined' && input instanceof Request;
  const url = new URL(isRequest ? (input as Request).url : String(input), origin);
  const api = url.pathname.startsWith('/api/');
  if (!api && url.origin !== origin) return null;
  // Our own reports of trouble are not part of the trouble.
  if (/^\/api\/(?:report|client-error|csp-report)\b/.test(url.pathname)) return null;

  const call: Call = {
    kind: 'call',
    method: String(init?.method ?? (isRequest ? (input as Request).method : 'GET')).toUpperCase(),
    path: api ? url.pathname : /\/__data\.json$/.test(url.pathname) ? '/__data.json' : url.pathname
  };
  if (api && typeof init?.body === 'string' && init.body.length <= MAX_BODY) {
    try {
      const body = JSON.parse(init.body);
      if (url.pathname === '/api/action') {
        call.op = body?.actionKey;
        call.fields = kinds(body?.params);
      } else if (url.pathname === '/api/send') {
        call.op = body?.data?.queId ?? body?.queId;
        call.fields = kinds(body?.data?.arg ?? body?.arg);
      } else call.fields = kinds(body);
    } catch {
      // not JSON
    }
  }
  return call;
}

/** The code and the reasons of a refused action, from its answer. */
export function readRefusal(body: unknown): { code?: string; why?: string[] } {
  const error = (body as { error?: { code?: unknown; details?: unknown } } | null)?.error;
  if (!error || typeof error !== 'object') return {};
  const why = Array.isArray(error.details) ? error.details.filter((d): d is string => typeof d === 'string') : undefined;
  return { code: typeof error.code === 'string' ? error.code : undefined, ...(why?.length ? { why } : {}) };
}

export function keepPage(route: string | null | undefined, params: Record<string, string> = {}): void {
  here = { route: route || '/', ids: params };
  keep({ kind: 'page', ...here });
}

export function keepError(error: unknown): void {
  const e = error as { name?: unknown; message?: unknown; stack?: unknown } | null | undefined;
  const text = String(e?.message ?? error ?? '');
  // One error reaches both kit's hook and the window; it is one event.
  const last = kept[kept.length - 1];
  if (last?.kind === 'error' && last.text === text) return;
  keep({ kind: 'error', name: String(e?.name ?? 'Error'), text, at: framesOf(e?.stack) });
}

/** Starts keeping. Once, from hooks.client.js, before the page makes its first call. */
export function watchPage(win: Window & typeof globalThis = window): void {
  if (watching) return;
  watching = true;

  const send = win.fetch;
  win.fetch = function (input: RequestInfo | URL, init?: RequestInit) {
    let call: Call | null = null;
    try {
      call = readCall(input, init, win.location.origin);
    } catch {
      // whatever it was, it is still sent
    }
    const answer = send.call(win, input, init);
    if (!call) return answer;
    const started = Date.now();
    const sent = call;
    return answer.then(
      (res) => {
        try {
          const e = { ...sent, status: res.status, ms: Date.now() - started, reqId: res.headers.get('x-request-id') ?? undefined };
          if (!res.ok && sent.path === '/api/action')
            res.clone().json().then((body) => keep({ ...e, ...readRefusal(body) }), () => keep(e));
          else keep(e);
        } catch {
          // keeping never gets in the way of an answer
        }
        return res;
      },
      (err) => {
        // A call the page itself gave up on is not a failure.
        if (err?.name !== 'AbortError') keep({ ...sent, status: 0, ms: Date.now() - started });
        throw err;
      }
    );
  } as typeof fetch;

  win.addEventListener('error', (e) => e.error && keepError(e.error));
  win.addEventListener('unhandledrejection', (e) => {
    if ((e.reason as { name?: string } | undefined)?.name !== 'AbortError') keepError(e.reason);
  });

  for (const level of ['error', 'warn'] as const) {
    const print = win.console[level];
    win.console[level] = (...args: unknown[]) => {
      // Only a text: what is printed beside it may be anything. An action's failure and an
      // error screen are already here, as the call and the error they were.
      if (typeof args[0] === 'string' && !/^\[(?:ActionClient|error)\]/.test(args[0])) keep({ kind: 'console', text: args[0] });
      print.apply(win.console, args);
    };
  }
}

/** What would be sent right now, already cleaned. */
export function snapshot(more: { lang?: string; app?: string } = {}): ReportContext | null {
  const now = Date.now();
  const root = document.documentElement;
  return cleanContext({
    page: here,
    env: {
      browser: navigator.userAgent,
      screen: `${window.innerWidth}x${window.innerHeight}`,
      online: navigator.onLine ? 'yes' : 'no',
      theme: root.classList.contains('dark') ? 'dark' : 'light',
      build: version,
      ...more
    },
    events: kept
      .filter((e) => now - e.time <= KEEP_MS)
      .map(({ time, ...e }) => ({ ...e, ago: Math.round((now - time) / 1000) }))
  });
}

/** Tests only. */
export function forget(): void {
  kept = [];
  here = { route: '/' };
}
