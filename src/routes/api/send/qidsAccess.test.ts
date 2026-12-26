/**
 * Coverage test for the /api/send permission manifest.
 *
 * Fails when qids.js and qidsAccess.js drift apart, so adding a new qid
 * forces a conscious classification (see docs/done/PLAN_API_PERMISSIONS.md).
 */

import { describe, it, expect } from 'vitest';
import { qids } from './qids.js';
import { qidsAccess } from './qidsAccess.js';

const VALID_KINDS = ['user', 'serviceAdmin', 'serviceConsensus', 'serviceMeetings', 'apiKey', 'anonymous'];

describe('qidsAccess manifest', () => {
  it('classifies every qid defined in qids.js', () => {
    const missing = Object.keys(qids).filter((qid) => !(qid in qidsAccess));
    expect(
      missing,
      `Unclassified qids — add them to qidsAccess.js (or regenerate with scripts/build-qids-access.mjs): ${missing.join(', ')}`
    ).toEqual([]);
  });

  it('has no stale entries for qids that no longer exist', () => {
    const stale = Object.keys(qidsAccess).filter((qid) => !(qid in qids));
    expect(
      stale,
      `qidsAccess.js entries with no matching qid in qids.js: ${stale.join(', ')}`
    ).toEqual([]);
  });

  it('every entry has a non-empty allow list of valid principal kinds', () => {
    for (const [qid, entry] of Object.entries(qidsAccess)) {
      expect(Array.isArray((entry as any).allow), `${qid}: allow must be an array`).toBe(true);
      expect((entry as any).allow.length, `${qid}: allow must not be empty`).toBeGreaterThan(0);
      for (const kind of (entry as any).allow) {
        expect(VALID_KINDS, `${qid}: invalid principal kind "${kind}"`).toContain(kind);
      }
    }
  });

  it('consensus qids allow serviceConsensus but not serviceAdmin', () => {
    // Mirror of CONSENSUS_QIDS in +server.js — a service call to these must
    // carry the consensus secret; the plain admin service path is denied.
    const consensusQids = [
      '39GetNegotiation', '40CreateNegotiation', '41CreatePosition', '42UpdatePosition',
      'GetNegotiationByToken', 'ListLocalNegotiations',
      'ListArguments', 'CreateArgument', 'UpdateArgument', 'ListPlaces',
      'ListIssues', 'ListClauses', 'CreateIssue', 'CreateClause', 'UpdateClause'
    ];
    for (const qid of consensusQids) {
      const entry = (qidsAccess as Record<string, { allow: string[] }>)[qid];
      expect(entry, `missing manifest entry for consensus qid ${qid}`).toBeDefined();
      expect(entry.allow, `${qid} must allow serviceConsensus`).toContain('serviceConsensus');
      expect(entry.allow, `${qid} must not allow serviceAdmin`).not.toContain('serviceAdmin');
    }
  });

  it('grants serviceMeetings only the reads the meetings app needs', () => {
    // The meetings app authenticates with x-meetings-secret and acts for a
    // guest, who has no JWT. Keep that grant to reads, and to the smallest
    // set that renders a guest's meeting page — this test is the tripwire.
    const expected = ['59GetMeetingDetails'];
    const granted = Object.entries(qidsAccess)
      .filter(([, entry]) => (entry as { allow: string[] }).allow.includes('serviceMeetings'))
      .map(([qid]) => qid);
    expect(granted.sort()).toEqual(expected.sort());
  });

  it('opens no write of a recurring resource, its cycles or their clock to a member', () => {
    // These take any id. The actions check whose row it is and write past
    // /api/send, so a member who calls one directly must be refused.
    const isWrite = (qid: string) => /^\s*mutation\b/.test((qids as Record<string, string>)[qid]);
    const recurring = Object.keys(qids).filter(
      (qid) =>
        isWrite(qid) &&
        (/^mrs?[A-Z]/.test(qid) ||
          /\b(create|update|delete)(Mashabetahalich|Maap|Rikmash)\b|\bupdateTimegrama\b/.test(
            (qids as Record<string, string>)[qid]
          ))
    );
    expect(recurring).toContain('mrUpdateCycleMaap');
    expect(recurring).toContain('153addVoteToMaap');
    expect(recurring).toContain('35updateTimeGrama');
    const open = recurring.filter((qid) =>
      (qidsAccess as Record<string, { allow: string[] }>)[qid].allow.some((kind) => kind !== 'serviceAdmin')
    );
    expect(open, `reachable by a member with any id: ${open.join(', ')}`).toEqual([]);
  });
});
