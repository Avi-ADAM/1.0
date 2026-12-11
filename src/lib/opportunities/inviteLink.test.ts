import { describe, it, expect } from 'vitest';
import { buildInviteLink, parseInviteLink, INVITE_PATH } from './inviteLink';

const parse = (path: string) => parseInviteLink(new URL(path, 'https://x.test').searchParams);

describe('inviteLink', () => {
  it('round-trips an invitation to a rikma I am in', () => {
    const path = buildInviteLink('20', { projectId: '5', missionIds: ['50', 'x', '51'], resourceIds: ['60'], note: 'Hi & welcome' });
    expect(path.startsWith(`${INVITE_PATH}?`)).toBe(true);
    expect(parse(path)).toEqual({
      personId: '20',
      preset: { projectId: '5', missionIds: ['50', '51'], resourceIds: ['60'], note: 'Hi & welcome' }
    });
  });

  it('round-trips a new rikma together', () => {
    const path = buildInviteLink('20', { found: { projectName: 'Studio', missionName: 'UX', nhours: 10, valph: 120.456 } });
    expect(parse(path)).toEqual({
      personId: '20',
      preset: { found: { projectName: 'Studio', missionName: 'UX', nhours: 10, valph: 120.46 } }
    });
  });

  it('names nobody without a numeric person id, and drops what is not an id', () => {
    expect(parse('/hub/opportunities')).toBeNull();
    expect(parse('/hub/opportunities?invite=abc')).toBeNull();
    expect(parse('/hub/opportunities?invite=20&rikma=5;drop&m=1')).toEqual({ personId: '20', preset: {} });
  });

  it('caps the note and the names', () => {
    const p = parse(buildInviteLink('20', { note: 'x'.repeat(5000), found: { projectName: 'n'.repeat(500), missionName: 'm' } }));
    expect(p!.preset.note!.length).toBe(1000);
    expect(p!.preset.found!.projectName.length).toBe(120);
  });
});
