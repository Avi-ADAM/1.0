/** What the page and the database worker agree on. Apart, because the worker must not import the file that starts it. */
import type { Slice } from '$lib/dataLayer/slice';

/** The private folder the files are in, and the lock every tab takes before touching them. */
export const DB_DIR = '1lev1-db';
export const DB_LOCK = '1lev1-db';

export type DeviceAsk = {
  /** the signed-in member: a file each, and only theirs is on the device */
  uid: string;
  /** which copy, `project:45` */
  name: string;
  query: string;
  variables: Record<string, unknown>;
  /** put this in its place first */
  keep?: { tag: string; at: number; slice: Slice };
  /** the server says the copy still stands, as of now */
  seen?: number;
};

/** `at`: when the server last said this is how things are. */
export type DeviceCopy = { tag: string; at: number; data: Record<string, unknown> };
