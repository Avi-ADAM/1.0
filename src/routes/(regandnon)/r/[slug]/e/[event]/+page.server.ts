import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { strapiClient } from '$lib/server/actions';
import { resolveRikmaFromPath } from '$lib/server/apiPublic/rikmaPath.js';
import { readRikmaIdentity } from '$lib/server/rikmaPublic/loadRikmaPage.js';
import { isHeld } from '$lib/server/discovery/held.js';
import { EVENT_SLUG_RE } from '$lib/events/validate';
import { eventPath } from '$lib/events/model';
import { canRegister, seatsLeft, takenBySession } from '$lib/events/sessions';
import { eventRun, eventsLive, loadEventBySlug, loadSeats } from '$lib/server/events/store';
import { translateSurface, eventPageGroups } from '$lib/server/translation/surfaces.js';
import { markTranslated } from '$lib/server/seo/ugcIndex.js';

/**
 * A rikma event's landing page (docs/done/PLAN_EVENTS_WEBINARS.md §3).
 *
 * Public, server-rendered, in the rikma's look. The event is read with the
 * service token and handed to the page through `toEventView` *without*
 * secrets, so no session's join link is ever in this payload (§1.4).
 *
 * A draft or a proposal is shown to the rikma's members only — that is how
 * they read the page they are asked to approve; anyone else gets a 404.
 */
export const load: PageServerLoad = async ({ params, locals, fetch, url, cookies }) => {
  const eventSlug = String(params.event ?? '').toLowerCase();
  if (!EVENT_SLUG_RE.test(eventSlug)) error(404, 'Not found');

  const resolved = await resolveRikmaFromPath(params.slug, (qid, vars) => strapiClient.execute(qid, vars), {
    search: url.search,
    address: ({ slug, projectId }) => eventPath({ slug, id: projectId }, eventSlug)
  });
  if (resolved.kind === 'notFound') error(404, 'Not found');
  if (resolved.kind === 'redirect') redirect(301, resolved.location);
  const projectId = resolved.projectId;

  const run = eventRun(fetch);
  if (!(await eventsLive(run))) error(404, 'Not found');

  const event = await loadEventBySlug(run, projectId, eventSlug, { withSecrets: false });
  if (!event || event.archived) error(404, 'Not found');

  const uid = (locals as any).uid ? String((locals as any).uid) : null;
  let isMember = false;
  let projectName = '';
  const base = await strapiClient.execute('getProjectBaseInfo', { pid: projectId }, undefined, fetch).catch(() => null);
  const attrs = base?.data?.project?.data?.attributes;
  projectName = attrs?.projectName ?? '';
  if (uid) isMember = ((attrs?.user_1s?.data ?? []) as any[]).some((u) => String(u.id) === uid);

  const isPublic = event.status === 'published' || event.status === 'closed';
  if (!isPublic && !isMember) error(404, 'Not found');
  // Hidden by the check at publishing: its rikma still opens it (PLAN_PUBLISH_SCAN).
  if (isHeld('rikmaEvent', event.id) && !isMember) error(404, 'Not found');

  const identity = await readRikmaIdentity(projectId);
  const taken = takenBySession(await loadSeats(run, event.id).catch(() => []));
  const sessions = event.sessions
    .filter((s) => s.state !== 'cancelled')
    .map((s) => ({
      ...s,
      open: canRegister(s),
      seatsLeft: seatsLeft(s, taken[s.key] ?? 0),
      taken: taken[s.key] ?? 0
    }));

  // UGC translation (PLAN_UGC_TRANSLATION, W4): one batched cache read for
  // the page's own strings. Off unless TRANSLATE_SURFACES names `eventPage`;
  // a miss renders the member's words as written. Not for a preview — a
  // draft is read by its own rikma, in its own language.
  const { translations, pending } = isPublic
    ? await translateSurface('eventPage', eventPageGroups(event, projectName), (locals as any).lang, fetch, cookies.get('autoTranslate'))
    : { translations: null, pending: [] };
  // A real translation makes this page's `?lang=` variant indexable (ugcIndex.js).
  markTranslated(locals, translations);

  return {
    translations,
    pending,
    event,
    sessions,
    totalRegistered: Object.values(taken).reduce((a, b) => a + b, 0),
    rikma: { id: projectId, slug: identity?.slug ?? null, name: projectName },
    look: identity?.look ?? null,
    preview: !isPublic,
    isMember,
    registerUrl: `/api/v1/r/${encodeURIComponent(identity?.slug ?? projectId)}/events/${encodeURIComponent(event.slug)}/register`,
    canonical: `${url.origin}${eventPath({ slug: identity?.slug, id: projectId }, event.slug)}`
  };
};
