import { describe, expect, it } from 'vitest';
import { createdMissionHref, createdResourceHref } from './createdHref';

describe('createdMissionHref', () => {
  it.each([
    ['a running mission → its card, with the timer', { createdEntityType: 'mesimabetahalich', createdEntityId: '5' }, '/moach/7/progress/5'],
    ['an open mission → its card on the open board', { createdEntityType: 'openMission', createdEntityId: '5' }, '/moach/7/open#open-mission-5'],
    ['a proposal → its vote', { createdEntityType: 'pendm', createdEntityId: '5' }, '/moach/7/votes/pendm/5'],
    ['offered to a member → the candidacy vote', { createdEntityType: 'openMission', createdEntityId: '5', askId: '9' }, '/moach/7/votes/ask/9']
  ])('%s', (_name, md, href) => {
    expect(createdMissionHref('7', md)).toBe(href);
  });

  it('gives no page when nothing was created or the type is unknown', () => {
    expect(createdMissionHref('7', null)).toBeNull();
    expect(createdMissionHref('7', { createdEntityType: 'pendm' })).toBeNull();
    expect(createdMissionHref('7', { createdEntityType: 'x', createdEntityId: '1' })).toBeNull();
  });
});

describe('createdResourceHref', () => {
  const open = { id: '5', createdKind: 'OpenMashaabim' };
  it.each([
    ['an open resource → its card on the open board', open, '/moach/7/open#open-resource-5'],
    ['a proposal → its vote', { id: '5', createdKind: 'Pmash' }, '/moach/7/votes/pmash/5'],
    ['offered to a member → the offer vote', { ...open, askmId: '9' }, '/moach/7/votes/askm/9'],
    ['my recurring resource → its cycles', { ...open, mashabetahalichId: '3' }, '/moach/7/cycles/3'],
    ['a resource I provide → its process', { ...open, selfProvided: true }, '/moach/7/processes/mash-5']
  ])('%s', (_name, r, href) => {
    expect(createdResourceHref('7', r)).toBe(href);
  });

  it('gives no page when nothing was created or the kind is unknown', () => {
    expect(createdResourceHref('7', undefined)).toBeNull();
    expect(createdResourceHref('7', { id: '5' })).toBeNull();
  });
});
