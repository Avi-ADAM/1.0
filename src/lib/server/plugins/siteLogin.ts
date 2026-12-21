/**
 * "Sign in with 1lev1, as a member of this rikma" for a site outside it
 * (docs/HOWTO_CONNECT_SITE.md): the site opens its own information to the
 * rikma's members and to nobody else, and keeps no password of theirs.
 *
 *   /site-login?rikma=<id|slug>&return=<https page of the site>&state=<random>
 *
 * The site must already be a tool of the rikma: the members added its page, and
 * only a page of that same origin is ever answered. The member sees where they
 * are being sent and what is passed on, and presses. The site gets the token a
 * tool gets in its frame (`frameToken`), in the fragment, so neither server's
 * log keeps it.
 */
import type { Toolset } from '$lib/plugins/types';
import { mintFrameToken, pageOrigin, type FrameKey } from './frameToken';

const MAX_STATE = 500;

export interface SiteLoginLink {
  rikma: string;
  /** Without a fragment: that place is ours to fill. */
  returnTo: string;
  origin: string;
  state: string;
}

export function readSiteLogin(params: URLSearchParams): SiteLoginLink | null {
  const rikma = (params.get('rikma') ?? '').trim();
  const page = params.get('return') ?? '';
  const state = params.get('state') ?? '';
  const origin = page.length <= 2000 ? pageOrigin(page) : null;
  if (!rikma || !origin || state.length > MAX_STATE) return null;
  const url = new URL(page);
  if (url.username || url.password) return null;
  url.hash = '';
  return { rikma, returnTo: url.href, origin, state };
}

/** The rikma's tool that this site is, while it is on. */
export const toolOfOrigin = (set: Toolset, origin: string) =>
  set.custom.find((c) => c.on && pageOrigin(c.page) === origin) ?? null;

export function siteLoginTarget(link: SiteLoginLink, projectId: string, uid: string, tool: string, key: FrameKey, now?: number): string {
  const { token } = mintFrameToken({ rikma: projectId, sub: uid, tool, aud: link.origin }, key, now);
  return `${link.returnTo}#${new URLSearchParams({ token, ...(link.state ? { state: link.state } : {}) })}`;
}
