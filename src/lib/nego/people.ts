/** Who stands behind a version: their name and picture, as the rikma's screens show a member. */
import { getProjectData } from '$lib/stores/projectStore';

export type Person = { id: string | null; name: string; pic: string | null };

const picOf = (user: any): string | null => {
  const file = user?.profilePic?.data?.attributes ?? user?.profilePic;
  return file?.formats?.thumbnail?.url ?? file?.url ?? null;
};

/**
 * A member is read from the rikma the page already holds; anyone else from what the
 * round carries (`user`). `name` is '' when neither knows them: the caller says who
 * it was in general ("the rikma", "the candidate").
 */
export function personOf(
  id: string | null,
  user: unknown,
  projectId: unknown,
  nameOf: (u: unknown) => string
): Person {
  const members = projectId != null ? ((getProjectData as any)(projectId, 'us') ?? []) : [];
  const member = id != null ? members.find((m: any) => String(m.id) === id) : null;
  const row: any = member?.attributes ?? user ?? null;
  return { id, name: row ? nameOf(row) || row.username || '' : '', pic: picOf(row) };
}

/** Someone a card knows only by name and picture, in the shape a user row has. */
export const asUser = (username: string | undefined, pic: string | undefined) => ({
  username,
  profilePic: pic?.startsWith('http') ? { url: pic } : null
});

type Said = { by: string | null; byUser?: unknown; side: 'candidate' | 'project' | null };

/** The author of a version, named in general when nobody knows them by name. */
export function authorOf(
  v: Said,
  projectId: unknown,
  nameOf: (u: unknown) => string,
  t: (key: string) => string
): Person {
  const p = personOf(v.by, v.byUser, projectId, nameOf);
  if (p.name) return p;
  const key = v.side === 'candidate' ? 'candidate' : v.side === 'project' ? 'rikma' : 'someone';
  return { ...p, name: t(`nego.v.${key}`) };
}
