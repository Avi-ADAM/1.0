import { redirect, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { fetchRikmaRef, strapiRun } from '$lib/server/apiPublic/catalog.js';
import { resolveRikmaFromPath } from '$lib/server/apiPublic/rikmaPath.js';
import { rikmaOf } from '$lib/server/decision/question';
import { frameKey } from '$lib/server/plugins/frameKey';
import { readToolset } from '$lib/server/plugins/installs';
import { readSiteLogin, siteLoginTarget, toolOfOrigin } from '$lib/server/plugins/siteLogin';

/** The page says it in the reader's language: `store.siteLogin.problem.<key>`. */
type Problem = 'badLink' | 'noRikma' | 'notMember' | 'notConnected' | 'unavailable';

async function check(url: URL, uid: string | false | null | undefined, fetchFn: typeof fetch) {
  const no = (problem: Problem, rikma: string | null = null, host: string | null = null) => ({ ok: false as const, problem, rikma, host });
  const link = readSiteLogin(url.searchParams);
  if (!link) return no('badLink');
  if (!uid) redirect(303, `/login?from=${encodeURIComponent(url.pathname + url.search)}`);
  const host = new URL(link.origin).hostname;
  const run = strapiRun(fetchFn);
  const at = await resolveRikmaFromPath(link.rikma, run, { move: false });
  if (at.kind !== 'ok') return no('noRikma', null, host);
  const [ref, rikma, set] = await Promise.all([
    fetchRikmaRef(run, at.projectId),
    rikmaOf(run, at.projectId),
    readToolset(run, at.projectId, { fresh: true })
  ]);
  if (!ref || !rikma) return no('noRikma', null, host);
  const name = ref.name ?? '';
  if (!rikma.memberIds.includes(String(uid))) return no('notMember', name, host);
  const tool = toolOfOrigin(set, link.origin);
  if (!tool) return no('notConnected', name, host);
  const key = frameKey();
  if (!key) return no('unavailable', name, host);
  return { ok: true as const, link, projectId: at.projectId, uid: String(uid), tool, key, rikma: name, host };
}

export const load: PageServerLoad = async ({ url, locals, fetch }) => {
  const r = await check(url, locals.uid, fetch);
  if (r.ok === false) return { problem: r.problem, rikma: r.rikma, host: r.host, site: null };
  return { problem: null, rikma: r.rikma, host: r.host, site: r.tool.name };
};

export const actions: Actions = {
  default: async ({ url, locals, fetch }) => {
    const r = await check(url, locals.uid, fetch);
    if (r.ok === false) return fail(400, {});
    redirect(303, siteLoginTarget(r.link, r.projectId, r.uid, r.tool.key, r.key), { external: true });
  }
};
