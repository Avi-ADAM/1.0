// Every rikma runs on the Space; SPACE_SYNC is the one switch, and the old
// localStorage flag stays a developer override.

import { describe, it, expect } from 'vitest';
import { decideSpaceSync, spaceSyncIsOff, SPACE_SYNC_OVERRIDE_ON } from './syncFlag';

describe('spaceSyncIsOff', () => {
  it('unset is on in production and off on a dev server', () => {
    for (const raw of [undefined, null, '', '  ']) {
      expect(spaceSyncIsOff(raw)).toBe(false);
      expect(spaceSyncIsOff(raw, true)).toBe(true);
    }
  });

  it('off and on win over the default, in any case', () => {
    expect(spaceSyncIsOff('off')).toBe(true);
    expect(spaceSyncIsOff(' OFF ')).toBe(true);
    expect(spaceSyncIsOff('on', true)).toBe(false);
  });
});

describe('decideSpaceSync', () => {
  it('is on for every rikma, with no list to be on', () => {
    expect(decideSpaceSync({ override: null, projectId: '12', off: false })).toBe(true);
    expect(decideSpaceSync({ override: null, projectId: 987, off: false })).toBe(true);
  });

  it('the server switch stops every rikma', () => {
    expect(decideSpaceSync({ override: null, projectId: '12', off: true })).toBe(false);
  });

  it('says nothing for a call with no rikma (a vault space)', () => {
    for (const projectId of [undefined, null, '']) {
      expect(decideSpaceSync({ override: null, projectId, off: false })).toBe(false);
    }
  });

  it('developer override: on for every space, and only by its exact value', () => {
    expect(decideSpaceSync({ override: SPACE_SYNC_OVERRIDE_ON, projectId: '12', off: true })).toBe(true);
    expect(decideSpaceSync({ override: SPACE_SYNC_OVERRIDE_ON, off: true })).toBe(true);
    for (const override of ['0', 'true', 'yes', ' 1', '']) {
      expect(decideSpaceSync({ override, projectId: '12', off: true })).toBe(false);
    }
  });
});
