/**
 * A hosted plugin's data, declared (docs/HOWTO_ADD_PLUGIN.md).
 *
 * A hosted plugin is code in this repo that runs on this server. It says here
 * which kinds of record it keeps and what each may hold; the platform does the
 * rest — one store (plugin-record), one pair of write actions
 * (`saveHostedRecords`, `deleteHostedRecord`), the membership check, the "is it
 * on in this rikma" check, realtime. So a new plugin adds no collection, no
 * qid and no action of its own just to keep something.
 */

import type { Values } from '$lib/decision/question';

/** A record as its plugin reads it: its own fields, with the id it chose. */
export type HostedRecord = { id: string } & Record<string, unknown>;

/** Everything a plugin keeps in one rikma, by kind. */
export type HostedData = Record<string, HostedRecord[]>;

export interface RecordRef {
  kind: string;
  id: string;
}

export interface HostedPlugin {
  key: string;
  /**
   * Each kind's gate: the record as it may be stored, or null when it is not
   * one. It runs on every write, and on every read (a row is JSON somebody
   * once wrote), so it must accept what it returned.
   */
  kinds: Readonly<Record<string, (raw: Record<string, unknown>) => HostedRecord | null>>;
  /** What goes away with a record. */
  dependents?: (ref: RecordRef, all: HostedData) => RecordRef[];
  /**
   * A plugin that brings things to the rikma's decision (`proposeQuestion`): the
   * records to save once it was decided. `externalId` is the id it asked with,
   * `go: false` means "leave it as it is". Pure, and it may run after the record
   * it is about was deleted. The values are what the members agreed on, not
   * what was asked, so read each one as you would any input.
   */
  onDecision?: (
    decided: { externalId: string; go: boolean; values: Values },
    all: HostedData
  ) => { kind: string; data: HostedRecord }[];
}

/** How many records one call may save. */
export const MAX_SAVE = 200;
