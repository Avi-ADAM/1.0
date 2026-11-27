// F3 batch 4, option B — the joiner signs their own project.join. No format
// change: the event is exactly the one the vectors already freeze.

import { describe, it, expect } from 'vitest';
import { deriveConsentEventFromAction } from '$lib/client/shadowSign';
import { project } from '../projection';
import type { ConsentEvent } from '../event';
import { planLazyJoin, projectJoinConsentSpec } from './joinLazy';

const ev = (id: string, actor: string, action: string, sid = '45'): ConsentEvent =>
  ({
    v: 1, id, actor, device: 'd', action, subject: { type: 'project', id: sid },
    parents: [], ts: 1, nonce: 'n', sig: 's'
  }) as ConsentEvent;

const base = {
  projectId: '45',
  myId: '261',
  memberIds: ['256', '258', '261'],
  chainMembers: new Set(['256', '258']),
  genesisMatured: true,
  events: [ev('j1', '256', 'project.join'), ev('j2', '258', 'project.join')]
};

describe('planLazyJoin', () => {
  it('a member the chain does not count signs their own join', () => {
    expect(planLazyJoin(base)).toEqual({ spec: projectJoinConsentSpec, params: { projectId: '45' } });
  });

  it('signs nothing before the genesis matured, for a non-member, or for one already counted', () => {
    expect(planLazyJoin({ ...base, genesisMatured: false })).toBeNull();
    expect(planLazyJoin({ ...base, memberIds: ['256', '258'] })).toBeNull();
    expect(planLazyJoin({ ...base, chainMembers: new Set(['256', '258', '261']) })).toBeNull();
    expect(planLazyJoin({ ...base, myId: null })).toBeNull();
  });

  it('a member who joined once and left is not re-joined (the dedupe key would fold it)', () => {
    const events = [...base.events, ev('j3', '261', 'project.join'), ev('l3', '261', 'project.leave')];
    expect(planLazyJoin({ ...base, events })).toBeNull();
    // A join in another rikma does not count.
    expect(planLazyJoin({ ...base, events: [...base.events, ev('j4', '261', 'project.join', '46')] })).not.toBeNull();
  });

  it('acceptance: the signed join adds the signer — the joiner — to the chain', () => {
    const job = planLazyJoin(base)!;
    const t = deriveConsentEventFromAction(job.spec, job.params)!;
    expect(t.action).toBe('project.join');
    expect(t.subject).toEqual({ type: 'project', id: '45' });
    const join = { ...ev('j9', '261', t.action), subject: t.subject, predicate: t.predicate } as ConsentEvent;
    const state = project([...base.events, join], '45');
    expect([...state.members].sort()).toEqual(['256', '258', '261']);
  });
});
