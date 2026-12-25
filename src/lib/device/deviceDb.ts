/** The page's side of the database on the device (./db.worker), started with the first question. */
import { DB_DIR, DB_LOCK, type DeviceAsk, type DeviceCopy } from './names';

const PATIENCE_MS = 20_000;

let worker: Worker | null = null;
let last = 0;
const waiting = new Map<number, { resolve: (c: DeviceCopy | null) => void; reject: (e: Error) => void }>();

function stop(why: string) {
  worker?.terminate();
  worker = null;
  for (const w of waiting.values()) w.reject(new Error(why));
  waiting.clear();
}

function start(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('./db.worker.ts', import.meta.url), { type: 'module', name: DB_DIR });
  worker.addEventListener('message', (e: MessageEvent<{ n: number; copy?: DeviceCopy | null; error?: string }>) => {
    const w = waiting.get(e.data.n);
    waiting.delete(e.data.n);
    if (e.data.error !== undefined) w?.reject(new Error(e.data.error));
    else w?.resolve(e.data.copy ?? null);
  });
  worker.addEventListener('error', () => stop('the device database did not start'));
  return worker;
}

/** What the copy on this device answers, or null when there is none. Throws when the device cannot. */
export function askDevice(ask: DeviceAsk): Promise<DeviceCopy | null> {
  return new Promise((resolve, reject) => {
    const n = ++last;
    const timer = setTimeout(() => {
      waiting.delete(n);
      reject(new Error('the device database did not answer'));
    }, PATIENCE_MS);
    const done = <T>(f: (v: T) => void) => (v: T) => (clearTimeout(timer), f(v));
    waiting.set(n, { resolve: done(resolve), reject: done(reject) });
    try {
      start().postMessage({ n, ...ask });
    } catch (e) {
      waiting.delete(n);
      clearTimeout(timer);
      reject(e as Error);
    }
  });
}

/** Signing out takes the rikmas off the device with the session. */
export async function clearDeviceDb(): Promise<void> {
  stop('signed out');
  try {
    const root = await navigator.storage?.getDirectory?.();
    await navigator.locks?.request(DB_LOCK, () => root?.removeEntry(DB_DIR, { recursive: true }));
  } catch {
    // never made here
  }
}
