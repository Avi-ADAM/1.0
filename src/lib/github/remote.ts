/**
 * Which rikma a working copy belongs to. Pure.
 *
 * A coding agent knows the folder it works in, and from it the git remote
 * (`git remote get-url origin`). That is enough to find the rikma: a connected
 * repository is a `project-repo` row (owner/name), and a rikma that never
 * installed the GitHub app may still name its repository in `githublink`.
 * `whereAmIWorkingTool` turns the answer into "these are your missions there,
 * shall I start a timer?".
 */

export interface RepoKey {
  owner: string;
  name: string;
}

const HOST = /^(?:www\.)?github\.com$/i;

/**
 * A git remote or a repository URL → owner/name. Accepts the spellings git and
 * people write: `https://github.com/o/r(.git)`, `git@github.com:o/r.git`,
 * `ssh://git@github.com/o/r.git`, `github.com/o/r/tree/main`, and a bare `o/r`.
 * Anything not on GitHub is null: a remote on another host says nothing about
 * a GitHub-connected rikma.
 */
export function parseRepoRemote(input: unknown): RepoKey | null {
  if (typeof input !== 'string') return null;
  let s = input.trim();
  if (!s) return null;

  // scp-like: git@github.com:owner/name.git
  const scp = /^[\w.-]+@([\w.-]+):(.+)$/.exec(s);
  if (scp && !s.includes('://')) {
    if (!HOST.test(scp[1])) return null;
    return ownerName(scp[2]);
  }

  // bare owner/name
  if (/^[\w.-]+\/[\w.-]+(?:\.git)?\/?$/.test(s) && !/^[\w.-]+\.[a-z]{2,}\//i.test(s)) {
    return ownerName(s);
  }

  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = `https://${s}`;
  let url: URL;
  try {
    url = new URL(s);
  } catch {
    return null;
  }
  if (!HOST.test(url.hostname)) return null;
  return ownerName(url.pathname);
}

function ownerName(path: string): RepoKey | null {
  const parts = path.replace(/^\/+/, '').split('/').filter(Boolean);
  if (parts.length < 2) return null;
  const owner = parts[0];
  const name = parts[1].replace(/\.git$/i, '');
  if (!/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(name)) return null;
  return { owner, name };
}

/** GitHub owner and repository names are case-insensitive. */
export function sameRepo(a: RepoKey | null, b: RepoKey | null): boolean {
  return !!a && !!b && a.owner.toLowerCase() === b.owner.toLowerCase() && a.name.toLowerCase() === b.name.toLowerCase();
}

export function repoFullName(r: RepoKey): string {
  return `${r.owner}/${r.name}`;
}

/** A rikma's `githublink` names this repository (not a longer one that starts the same). */
export function githublinkNames(link: unknown, repo: RepoKey): boolean {
  if (typeof link !== 'string') return false;
  // A link field sometimes holds several links; any one of them is enough.
  return link.split(/[\s,]+/).some((part) => sameRepo(parseRepoRemote(part), repo));
}

export type RepoMatchVia = 'connectedRepo' | 'githublink';

export interface RikmaForRepo {
  projectId: string;
  projectName: string;
  via: RepoMatchVia;
}

/**
 * The rikmas this repository belongs to, from both sources. A connected
 * repository is the stronger link and wins when both name the same rikma;
 * only rikmas the caller is a member of are passed in.
 */
export function rikmasForRepo(
  repo: RepoKey,
  connected: { projectId: string; projectName: string; owner: string; name: string }[],
  linked: { projectId: string; projectName: string; githublink: string | null }[]
): RikmaForRepo[] {
  const out = new Map<string, RikmaForRepo>();
  for (const row of connected) {
    if (!sameRepo(repo, row)) continue;
    out.set(row.projectId, { projectId: row.projectId, projectName: row.projectName, via: 'connectedRepo' });
  }
  for (const p of linked) {
    if (out.has(p.projectId) || !githublinkNames(p.githublink, repo)) continue;
    out.set(p.projectId, { projectId: p.projectId, projectName: p.projectName, via: 'githublink' });
  }
  return [...out.values()];
}
