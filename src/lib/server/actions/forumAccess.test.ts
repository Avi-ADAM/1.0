import { describe, expect, it } from 'vitest';
import { collectForumEntitiesFromUserSources, normalizeForum, userCanAccessForum } from './forumAccess';

function user(id: string, username = `user-${id}`) {
  return { id, attributes: { username } };
}

function project(id: string, memberIds: string[]) {
  return {
    id,
    attributes: {
      projectName: `project-${id}`,
      profilePic: { data: null },
      user_1s: { data: memberIds.map((memberId) => user(memberId)) }
    }
  };
}

function forum(id: string, attributes: Record<string, any>) {
  return {
    id,
    attributes: {
      subject: 'Forum',
      updatedAt: '2026-05-13T10:00:00.000Z',
      messages: { data: [] },
      ...attributes
    }
  };
}

describe('forumAccess', () => {
  it('allows project members to access project forums', () => {
    const entity = forum('10', {
      project: { data: project('1', ['1', '2']) }
    });

    expect(userCanAccessForum(entity, '1')).toBe(true);
    expect(userCanAccessForum(entity, '3')).toBe(false);
  });

  it('allows only sender and receiver to access haluka forums', () => {
    const entity = forum('11', {
      project: { data: project('1', ['9']) },
      haluka: {
        data: {
          id: '5',
          attributes: {
            amount: 100,
            usersend: { data: user('1') },
            userrecive: { data: user('2') },
            project: { data: project('1', ['9']) }
          }
        }
      }
    });

    expect(userCanAccessForum(entity, '1')).toBe(true);
    expect(userCanAccessForum(entity, '2')).toBe(true);
    expect(userCanAccessForum(entity, '9')).toBe(false);
  });

  it('allows meeting participants to access meeting forums', () => {
    const entity = forum('12', {
      pgisha: {
        data: {
          id: '7',
          attributes: {
            name: 'Sync',
            pgishausers: {
              data: [
                { id: 'p1', attributes: { users_permissions_user: { data: user('1') } } },
                { id: 'p2', attributes: { users_permissions_user: { data: user('2') } } }
              ]
            }
          }
        }
      }
    });

    expect(userCanAccessForum(entity, '2')).toBe(true);
    expect(userCanAccessForum(entity, '3')).toBe(false);
  });

  it('allows ask owner and project members to access ask forums', () => {
    const entity = forum('13', {
      asks: {
        data: [
          {
            id: '3',
            attributes: {
              users_permissions_user: { data: user('8') },
              project: { data: project('1', ['1']) }
            }
          }
        ]
      }
    });

    expect(userCanAccessForum(entity, '8')).toBe(true);
    expect(userCanAccessForum(entity, '1')).toBe(true);
    expect(userCanAccessForum(entity, '2')).toBe(false);
  });

  it('normalizes forum links and message ownership', () => {
    const entity = forum('14', {
      project: { data: project('1', ['1']) },
      messages: {
        data: [
          {
            id: 'm1',
            attributes: {
              content: 'hello',
              when: '2026-05-13T10:00:00.000Z',
              users_permissions_user: { data: user('1', 'Bar') }
            }
          }
        ]
      }
    });

    const normalized = normalizeForum(entity, '1');

    expect(normalized?.href).toBe('/forum/14');
    expect(normalized?.lastMessage?.message).toBe('hello');
    expect(normalized?.lastMessage?.sentByMe).toBe(true);
  });

  it('shows a rich-text description as plain words in the second line', () => {
    const mission = (descrip: string) =>
      normalizeForum(
        forum('15', {
          project: { data: project('1', ['1']) },
          mesimabetahaliches: { data: [{ id: '9', attributes: { name: 'Videos', descrip } }] }
        }),
        '1'
      )?.subtitle;

    expect(mission('<p style="text-align: right">Film &amp; edit</p><p>Short clips</p>')).toBe(
      'Film & edit Short clips'
    );
    // An editor left empty still saves its paragraph — that is no description.
    expect(mission('<p></p>')).toBe('project-1');
  });
});

describe('collectForumEntitiesFromUserSources', () => {
  const answer = {
    usersPermissionsUser: {
      data: {
        id: '1',
        attributes: {
          projects_1s: {
            data: [
              {
                id: '7',
                attributes: {
                  projectName: 'Garden',
                  user_1s: { data: [{ id: '1' }, { id: '2' }] },
                  forums: { data: [forum('10', {}), forum('11', { haluka: { data: { id: '5', attributes: { usersend: { data: user('2') }, userrecive: { data: user('3') } } } } })] }
                }
              }
            ]
          },
          // The same rikma reached another way, without its members.
          asks: {
            data: [
              {
                id: '4',
                attributes: {
                  forums: {
                    data: [forum('10', { project: { data: { id: '7', attributes: { projectName: 'Garden' } } } })]
                  }
                }
              }
            ]
          }
        }
      }
    }
  };

  it('puts the rikma, read once, back on each of its forums', () => {
    const forums = collectForumEntitiesFromUserSources(answer);
    expect(forums.map((f) => f.id)).toEqual(['10', '11', '10']);
    for (const f of forums.filter((x) => x.id === '10')) {
      expect(userCanAccessForum(f, '1')).toBe(true);
      expect(normalizeForum(f, '1')).toMatchObject({ projectId: '7', projectName: 'Garden', recipients: ['1', '2'] });
    }
  });

  it('keeps a private forum of the rikma closed to its other members', () => {
    const transfer = collectForumEntitiesFromUserSources(answer).find((f) => f.id === '11');
    expect(userCanAccessForum(transfer, '1')).toBe(false);
    expect(userCanAccessForum(transfer, '2')).toBe(true);
  });
});
