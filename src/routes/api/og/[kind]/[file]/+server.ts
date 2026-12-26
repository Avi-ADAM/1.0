import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { sendToSer } from '$lib/send/sendToSer.js';
import {
  genericCard,
  maagadCard,
  missionCard,
  pickOffer,
  plain,
  pluginCard,
  rikmaCard,
  siteCard,
  wishCard,
  type MaagadCardData,
  type MissionCardData,
  type OgNode,
  type RikmaCardData,
  type WishCardData
} from '$lib/server/og/cards.js';
import { ogLang, type OgLang } from '$lib/server/og/labels.js';
import { isSitePage, pluginCopy, siteCopy, SITE_PAGE_PATH } from '$lib/server/og/sitePages.js';
import { readIdentity } from '$lib/server/rikmaIdentity/identity.js';
import { rikmaPath } from '$lib/rikmaAddress/rikmaUrl.js';
import { renderCard } from '$lib/server/og/render.js';
import { rikmaCurrency } from '$lib/money/resolve.js';
import { guestMayOpenWish } from '$lib/server/wish/guestView.js';
import { strapiClient } from '$lib/server/actions/index.js';
import { serverTranslator } from '$lib/server/notices/translate';
import { openPlan } from '$lib/server/wishPlan/store.js';
import { missingLine } from '$lib/wishPlan/view.js';

/**
 * GET /api/og/maagad/<id>.png · GET /api/og/wish/<id>.png  (?lang=he|en|ar|ru|es|zh)
 * GET /api/og/mission/<id>.png · GET /api/og/project/<id>.png  (a rikma's page)
 * GET /api/og/site/<home|consensus|partnership|plugins>.png  (fixed pages, in their own words)
 * GET /api/og/plugin/<key>.png  (a plugin of the store, in the words of its page)
 * GET /api/og/plan/<share key>.png  (a living wish: its title and what is still missing)
 *
 * The share card behind a public demand page's `og:image` — see
 * PLAN_MARKETING_GLOBAL §4 (loops 1 and 4) and `$lib/server/og/cards.ts`.
 *
 * Public and anonymous, like /api/badge: WhatsApp, Telegram, Facebook, X and
 * Slack fetch it with no cookie. It shows only what the page itself shows a
 * guest — aggregate counts, the offer's figures, the wish's title — and reads
 * with the service token the way the pages do for anonymous visitors. A wish
 * its owner has not opened to guests, or an id that does not exist, gets the
 * brand card: a 200 so the unfurl is still branded, nothing about the object.
 *
 * The pages put a version token in the image URL (signatures, members, offers)
 * so a changed pool is a new URL and the chat apps' own caches do not keep
 * showing "7 of 10" after the tenth signature.
 */
export const GET: RequestHandler = async ({ params, url, fetch }) => {
  const kind = params.kind;
  const lang = ogLang(url.searchParams.get('lang'));

  if (kind === 'site') {
    const page = /^([a-z]{1,20})\.png$/.exec(params.file)?.[1] ?? '';
    if (!isSitePage(page)) throw error(404, 'Not found');
    // Fixed words from the translation files: the same card until a deploy.
    return pngResponse(await renderCard(siteCard(siteCopy(page, lang), SITE_PAGE_PATH[page], lang)), true);
  }

  if (kind === 'plugin') {
    const copy = pluginCopy(/^([a-z0-9-]{1,40})\.png$/.exec(params.file)?.[1] ?? '', lang);
    if (!copy) throw error(404, 'Not found');
    return pngResponse(await renderCard(pluginCard(copy, lang)), true);
  }

  if (kind === 'plan') {
    // By its share key, like the page: what the card says is what is still missing.
    const key = /^(\d{1,12}\.[A-Za-z0-9_-]{43})\.png$/.exec(params.file)?.[1] ?? '';
    const plan = await openPlan(key, {}, { strapi: strapiClient, fetch }).catch(() => null);
    const tr = serverTranslator(lang);
    const card = siteCard({ kicker: tr('wishPlan.page.kicker'), title: plan?.view.title || tr('wishPlan.page.kicker'), sub: plan ? missingLine(plan.view, tr) : '' }, '/plan', lang);
    return pngResponse(await renderCard(card), !!plan, true);
  }

  const m = /^(\d{1,12})\.png$/.exec(params.file);
  if (!m || (kind !== 'maagad' && kind !== 'wish' && kind !== 'mission' && kind !== 'project'))
    throw error(404, 'Not found');
  const id = m[1];

  let tree: OgNode | null = null;
  try {
    if (kind === 'project') {
      const d = await loadProject(id, fetch, lang);
      if (d) tree = rikmaCard(d, lang);
    } else if (kind === 'maagad') {
      const d = await loadMaagad(id, fetch);
      if (d) tree = maagadCard(d, lang);
    } else if (kind === 'mission') {
      const d = await loadMission(id, fetch, lang);
      if (d) tree = missionCard(d, lang);
    } else {
      const d = await loadWish(id, fetch);
      if (d) tree = wishCard(d, lang);
    }
  } catch (e) {
    console.error('[og] load failed', kind, id, e);
  }
  const found = !!tree;
  if (!tree) tree = genericCard(lang, kind);

  return pngResponse(await renderCard(tree), found, kind === 'wish');
};

function pngResponse({ png, complete }: { png: Buffer; complete: boolean }, found: boolean, closable = false): Response {
  // A fresh Uint8Array over an ArrayBuffer: Node's Buffer is typed over
  // ArrayBufferLike, which the Fetch BodyInit type does not accept.
  const body = new Uint8Array(png);
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Content-Length': String(png.length),
      // The URL carries a version token, so a long shared-cache life is safe;
      // the fallback stays short so a pool that appears is picked up quickly.
      // An owner can close a wish to guests, and a shared cache must not go on
      // showing it for a week after that.
      // A card that missed its Chinese or Hindi font is not worth keeping either.
      'Cache-Control': !found || !complete
        ? 'public, max-age=300'
        : closable
          ? 'public, max-age=3600'
          : 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

/* ----------------------------------------------------------------------- */

const ACTIVE_MEMBER = new Set(['interested', 'signed', 'active']);

async function loadMaagad(id: string, fetch: typeof globalThis.fetch): Promise<MaagadCardData | null> {
  const res: any = await sendToSer({ id }, '229queryMaagadFull', 0, 0, true, fetch);
  const node = res?.data?.maagad?.data;
  if (!node) return null;
  const a = node.attributes ?? {};

  const offers = (a.offers?.data ?? []).map((o: any) => {
    const oa = o.attributes ?? {};
    const departure = !!oa.matanot?.data?.id;
    return {
      title: oa.title ?? oa.matanot?.data?.attributes?.name ?? '',
      signedCount: Number(oa.signed_count ?? 0),
      min: oa.min_participants ?? null,
      max: oa.max_participants ?? null,
      deadline: oa.sign_deadline ?? null,
      status: oa.status_offer ?? 'open',
      // A departure's price moves with the group (PLAN_POOL_PRODUCT §4); a
      // plain threshold offer has a fixed unit price.
      price: departure ? (oa.price_current ?? null) : (oa.unit_price ?? null),
      currency: departure
        ? (oa.proposer_project?.data?.attributes?.currencyCode ?? null)
        : (oa.currency?.data?.attributes?.name ?? null),
      recurrence: oa.recurrence ?? null
    };
  });

  return {
    id: String(node.id),
    name: a.name ?? '',
    desc: a.canonical_desc ?? '',
    membersCount: (a.members?.data ?? []).filter((m: any) => ACTIVE_MEMBER.has(m?.attributes?.status_member)).length,
    scope: a.scope ?? 'local',
    frequency: a.frequency ?? null,
    status: a.status_maagad ?? 'forming',
    categories: (a.categories?.data ?? []).map((c: any) => c?.attributes?.name).filter(Boolean),
    offersCount: offers.length,
    best: pickOffer(offers)
  };
}

/**
 * The same read /availableMission/[id] makes for a guest (qid 51, service
 * token). An archived mission is not an offer anymore and gets the brand card.
 * Skill names follow the page: Hebrew from Strapi's own localization, every
 * other language the base name.
 */
async function loadMission(id: string, fetch: typeof globalThis.fetch, lang: string): Promise<MissionCardData | null> {
  const res: any = await sendToSer({ id }, '51GetOpenMissionById', 0, 0, true, fetch);
  const a = res?.data?.openMission?.data?.attributes;
  if (!a || !a.name || a.archived === true) return null;
  const project = a.project?.data ?? null;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
  const skills = (a.skills?.data ?? [])
    .map((s: any) => {
      const sa = s?.attributes ?? {};
      return lang === 'he' ? (sa.localizations?.data?.[0]?.attributes?.skillName ?? sa.skillName) : sa.skillName;
    })
    .filter(Boolean);
  return {
    id,
    name: a.name,
    descrip: a.descrip ?? '',
    projectName: project?.attributes?.projectName ?? null,
    hours: num(a.noofhours),
    perhour: num(a.perhour),
    currency: project ? rikmaCurrency(project) : (a.ratson?.data?.attributes?.entryCurrency ?? null),
    monthly: !!a.iskvua,
    skills
  };
}

async function loadWish(id: string, fetch: typeof globalThis.fetch): Promise<WishCardData | null> {
  // Same gate as /wish/[id] for a guest.
  if (!(await guestMayOpenWish(id, fetch))) return null;
  const res: any = await sendToSer({ id }, '105queryRatsonWithProposals', 0, 0, true, fetch);
  const node = res?.data?.ratson?.data;
  if (!node) return null;
  const a = node.attributes ?? {};
  const owner = a.users_permissions_users?.data?.[0];
  const ownerName = owner?.attributes?.username ?? owner?.username ?? '';

  return {
    id: String(node.id),
    name: a.name ?? '',
    longDes: a.longDes || a.desc || '',
    ownerName: String(ownerName),
    proposalsCount: (res?.data?.ratsonProposals?.data ?? []).length,
    startDate: a.startDate ?? null,
    locationHint: a.location_hint ?? null,
    totalBounti: typeof a.totalbounti === 'number' ? a.totalbounti : null,
    fulfilled: !!a.fulfilled || a.status_ratson === 'fulfilled',
    missionsCount: (a.extracted_missions ?? []).length,
    resourcesCount: (a.extracted_resources ?? []).length,
    values: (a.vallues?.data ?? []).map((v: any) => v?.attributes?.valueName).filter(Boolean),
    categories: (a.categories?.data ?? []).map((c: any) => c?.attributes?.name).filter(Boolean)
  };
}

/**
 * The same reads the rikma's page makes for a guest (qid 49 with the service
 * token, and the address/look). Openings past their end date are left out, as
 * the page leaves them out for a guest; values follow the page (Hebrew from
 * Strapi's localization, every other language the base name).
 */
async function loadProject(id: string, fetch: typeof globalThis.fetch, lang: OgLang): Promise<RikmaCardData | null> {
  const run = (qid: string, vars: Record<string, unknown>) => sendToSer(vars, qid, 0, 0, true, fetch);
  const [res, ident]: [any, Awaited<ReturnType<typeof readIdentity>>] = await Promise.all([
    run('49GetProjectById', { id }),
    readIdentity(run as any, id).catch(() => null)
  ]);
  const a = res?.data?.project?.data?.attributes;
  if (!a?.projectName) return null;

  const now = Date.now();
  const openMissions = (a.open_missions?.data ?? []).filter((om: any) => {
    const end = Date.parse(om?.attributes?.dates ?? '');
    return !(Number.isFinite(end) && end < now);
  }).length;

  const values = (a.vallues?.data ?? [])
    .map((v: any) => {
      const va = v?.attributes ?? {};
      return lang === 'he' ? (va.localizations?.data?.[0]?.attributes?.valueName ?? va.valueName) : va.valueName;
    })
    .filter(Boolean);

  const tagline = ident?.look?.profile?.tagline || plain(a.publicDescription, 160);
  const pic = a.profilePic?.data?.attributes;
  const logoUrl = pic?.formats?.small?.url ?? pic?.formats?.thumbnail?.url ?? pic?.url ?? null;

  return {
    id,
    path: rikmaPath({ id, slug: ident?.slug ?? null }),
    name: String(a.projectName),
    tagline: /^(undefined|null)$/i.test(tagline) ? '' : tagline,
    openMissions,
    members: (a.user_1s?.data ?? []).length,
    values,
    logo: await inlineImage(logoUrl, fetch)
  };
}

/**
 * A logo as a data URL, so satori never fetches on its own. https only, png or
 * jpeg (satori reads neither webp nor svg), under 2 MB, 3 s at most — a card
 * without its logo still renders.
 */
async function inlineImage(src: string | null, fetch: typeof globalThis.fetch): Promise<string | null> {
  if (!src || !/^https:\/\//i.test(src)) return null;
  try {
    const res = await fetch(src, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const type = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    if (type !== 'image/png' && type !== 'image/jpeg') return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 2_000_000) return null;
    return `data:${type};base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}
