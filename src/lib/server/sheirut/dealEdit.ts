/**
 * More hours on a part of a wish deal — the server half of `$lib/sheirut/dealEdit`
 * (QA_CONCIERGE_E2E C-14).
 *
 * A provider asks for more hours (or another rate) the way any member does: an
 * `editObject` proposal on their mission. When the mission is a part of a customer's deal,
 * this module tells the archive machinery who else has to sign (`ExtraSigners`): the
 * deal's customer, whenever the version on the table costs her more than she agreed. Once a
 * version is applied, the deal follows it — the part's ceiling becomes the new terms and
 * the deal's total moves by the difference.
 */

import type { ArchRound, ObjectChangeDecision } from '$lib/server/archive/read.js';
import type { ExtraSigners, ExtraSignersFor } from '$lib/server/archive/vote.js';
import { editedValue, raiseBy, raisesPart } from '$lib/sheirut/dealEdit.js';
import { bomAssignees, bomBillDelta, bomRaise, type BomTerm } from '$lib/shop/bomEditor.js';
import { loadDealDue, type QidRunner } from './dealDue.js';
import { releaseHeldHours } from './overCap.js';
import type { PricingTrack } from '$lib/sheirut/pricingTrack';

export interface MissionDeal {
  missionId: string;
  missionName: string;
  sheirutId: string;
  projectId: string | null;
  dealTotal: number;
  quant: number;
  /**
   * Who co-signs a raise of the part: the customers of an at-cost deal, nobody on a fixed
   * price (the part's terms are the rikma's business there — PLAN_DEAL_PRICING_TRACKS §3).
   */
  clientIds: string[];
  /** The track the deal was signed under (P3). */
  track: PricingTrack;
  /** The BOM line (`MatanotRecipeMission`) the mission carries. */
  lineKey: string;
  /** The price she agreed for the part — the ceiling. */
  cap: number;
  missionHours: number;
  missionRate: number;
  /** Σ value already filed on the part (its mission's `FinnishedMission.total`). */
  approved: number;
  providerId: string | null;
  providerName: string | null;
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Strapi errors must not pass for "no customer": that would let the rikma raise a part
 * she pays for without her. An empty answer is just "not a deal mission".
 */
function unwrap(res: any, what: string) {
  if (res?.errors?.length) throw new Error(`Could not read the deal of ${what}: ${JSON.stringify(res.errors).slice(0, 300)}`);
  return res?.data ?? res ?? null;
}

/** The wish deal a mission is a part of — or null for every ordinary mission. */
export async function loadMissionDeal(run: QidRunner, missionId: string): Promise<MissionDeal | null> {
  const data = unwrap(await run('398missionDeals', { id: String(missionId) }), `mission ${missionId}`);
  const node = data?.mesimabetahalich?.data;
  if (!node) return null;

  // Only a deal sold of a wish's product has parts with a ceiling; an ordinary rikma's
  // sales are skipped without the heavier read.
  const wishDeals = (node.attributes?.project?.data?.attributes?.sheiruts?.data ?? []).filter(
    (s: any) => s?.attributes?.matanot?.data?.attributes?.ratson?.data?.id
  );
  for (const s of wishDeals) {
    const due = await loadDealDue(run, String(s.id));
    if (!due) continue;
    const line = due.lines.find((l) => l.kind === 'mission' && l.missionId === String(node.id));
    if (!line) continue;
    const track = due.track;
    return {
      missionId: String(node.id),
      missionName: line.name,
      sheirutId: due.sheirutId,
      projectId: due.projectId,
      dealTotal: due.dealTotal,
      quant: due.quant,
      clientIds: track === 'atCost' ? due.customerIds : [],
      track,
      lineKey: line.key,
      cap: line.cap,
      missionHours: line.missionHours ?? 0,
      missionRate: line.missionRate ?? 0,
      approved: line.approved ?? 0,
      providerId: line.providerId,
      providerName: line.providerName ?? null
    };
  }
  return null;
}

/**
 * The deal follows an applied version: the line carries the new terms (so its ceiling is
 * the new value) and the deal's total moves by the difference. A deal that grows is not
 * fully paid any more (`moneyTransfered: false`, as when a gap is filled — C-19).
 *
 * On a fixed price only the line follows: she pays the price she signed, and a part's
 * new terms are the rikma's split of it, never a change to her bill (P3).
 */
export async function syncDealLine(
  run: QidRunner,
  deal: MissionDeal,
  round: { hm?: number | null; price?: number | null }
): Promise<{ changed: boolean; delta: number }> {
  const value = editedValue(round, deal);
  const delta = round2(value - deal.cap);
  if (Math.abs(delta) < 0.005) return { changed: false, delta: 0 };

  const hours = round.hm != null ? Number(round.hm) : deal.missionHours;
  const rate = round.price != null ? Number(round.price) : deal.missionRate;
  unwrap(await run('399updateDealLineTerms', { id: deal.lineKey, hoursPerUnit: hours, ratePerHour: rate }), 'the deal line');
  if (deal.track === 'fixed') return { changed: true, delta };

  const total = round2(Math.max(0, deal.dealTotal + delta * deal.quant));
  unwrap(
    await run('213updateSheirut', {
      id: deal.sheirutId,
      data: { total, price: round2(total / (deal.quant || 1)), ...(delta > 0 ? { moneyTransfered: false } : {}) }
    }),
    'the deal total'
  );
  return { changed: true, delta };
}

/** Extra signers that remember which deal they came from. */
export type DealSigners = ExtraSigners & { deal?: MissionDeal; recipe?: RecipeDeals };

/** Where a wish product's recipe is being sold right now. */
export interface ProductDeal {
  sheirutId: string;
  projectId: string | null;
  dealTotal: number;
  quant: number;
  track: PricingTrack;
  customerIds: string[];
}

export interface RecipeDeals {
  productName: string;
  projectId: string | null;
  sheirutId: string | null;
  deals: ProductDeal[];
}

/** The product's deals still running. Only a wish product's have a bill by parts. */
export async function loadProductDeals(run: QidRunner, productId: string): Promise<ProductDeal[]> {
  const data = unwrap(await run('productLiveDeals', { id: String(productId) }), `product ${productId}`);
  const out: ProductDeal[] = [];
  for (const s of data?.sheiruts?.data ?? []) {
    if (s?.attributes?.moneyTransfered === true) continue;
    const due = await loadDealDue(run, String(s.id));
    if (!due) continue;
    out.push({
      sheirutId: due.sheirutId,
      projectId: due.projectId,
      dealTotal: due.dealTotal,
      quant: due.quant,
      track: due.track,
      customerIds: due.customerIds
    });
  }
  return out;
}

/**
 * The extra signers of a recipe change on a wish product: the customers of its
 * at-cost deals, when the version asks them for more. It is how the rikma says
 * "making what you asked for takes more work", and her silence is not her yes.
 * On a fixed price she pays what she signed, so nobody but the rikma signs.
 */
export function signersFromProductDeals(run: QidRunner, deals: ProductDeal[], productName: string): DealSigners {
  const atCost = deals.filter((d) => d.track === 'atCost');
  return {
    recipe: { productName, projectId: deals[0]?.projectId ?? null, sheirutId: deals[0]?.sheirutId ?? null, deals },
    ids: [...new Set(atCost.flatMap((d) => d.customerIds))],
    needed: (round: ArchRound) => atCost.length > 0 && round.mode === 'keep' && bomRaise(round.bom ?? []) > 0,
    // The customers when it costs them more, and whoever it puts work on.
    requiredIds: (round: ArchRound) => {
      if (round.mode !== 'keep') return [];
      const clients = atCost.length > 0 && bomRaise(round.bom ?? []) > 0 ? atCost.flatMap((d) => d.customerIds) : [];
      return [...new Set([...clients, ...bomAssignees(round.bom)])];
    },
    onApplied: async (round: ArchRound) => {
      if (round.mode !== 'keep') return;
      const delta = bomBillDelta(round.bom ?? []);
      if (Math.abs(delta) < 0.005) return;
      for (const d of atCost) {
        const total = round2(Math.max(0, d.dealTotal + delta * d.quant));
        unwrap(
          await run('213updateSheirut', {
            id: d.sheirutId,
            data: { total, price: round2(total / (d.quant || 1)), ...(delta > 0 ? { moneyTransfered: false } : {}) }
          }),
          'the deal total'
        );
      }
    }
  };
}

/** Tell the customers the rikma needs more work than agreed, and waits for their signature. */
export async function notifyDealClientsOfRecipe(notifier: any, context: any, signers: DealSigners, terms: BomTerm[]): Promise<void> {
  const recipe = signers.recipe;
  const recipients = signers.ids.filter((c) => c !== String(context?.userId ?? ''));
  if (!notifier || !recipe?.sheirutId || recipients.length === 0) return;
  const more = bomRaise(terms);
  const name = recipe.productName;
  try {
    await notifier.notify(
      {
        recipients: { type: 'specificUsers', config: { userIdsParam: 'recipients' } },
        templates: {
          title: {
            he: 'כדי ליצור את מה שביקשת צריך עוד עבודה',
            en: 'Making what you asked for takes more work',
            ar: 'صنع ما طلبته يحتاج إلى عمل إضافي',
            ru: 'Для вашего заказа нужно больше работы',
            es: 'Hacer lo que pediste requiere más trabajo',
            fr: 'Réaliser ce que vous avez demandé demande plus de travail',
            zh: '要做出您要的东西，需要更多工作',
            hi: 'आपने जो माँगा है, उसे बनाने में और काम लगेगा',
            ja: 'ご依頼のものを作るには、もう少し作業が必要です'
          },
          body: {
            he: `ב"${name}" מבקשים עד ${more} יותר ממה שסוכם. בלי החתימה שלך זה לא נכנס לחשבון. אפשר לאשר, לבחור מה מזה נחוץ, או לדבר על זה בעמוד העסקה.`,
            en: `"${name}" asks for up to ${more} more than agreed. Without your signature it is not added to your bill. Approve, choose which of it you need, or talk it over on the deal page.`,
            ar: `في "${name}" يُطلب حتى ${more} أكثر مما اتُّفق عليه. بدون توقيعك لا يُضاف إلى حسابك. وافق، أو اختر ما تحتاجه منه، أو ناقش ذلك في صفحة الصفقة.`,
            ru: `В «${name}» просят до ${more} сверх согласованного. Без вашей подписи это не добавится к счёту. Одобрите, выберите, что из этого нужно, или обсудите на странице сделки.`,
            es: `En «${name}» se piden hasta ${more} más de lo acordado. Sin tu firma no se suma a tu cuenta. Apruébalo, elige qué necesitas o conversa en la página del trato.`,
            fr: `« ${name} » demande jusqu’à ${more} de plus que convenu. Sans votre signature, cela ne s’ajoute pas à votre facture. Approuvez, choisissez ce dont vous avez vraiment besoin, ou discutez-en sur la page de l’accord.`,
            zh: `"${name}" 请求比约定多出最多 ${more}。没有您的签署，这部分不会计入您的账单。您可以批准、选择其中真正需要的部分，或在交易页面上商量。`,
            hi: `"${name}" में तय से ${more} तक अधिक माँगा गया है। आपके हस्ताक्षर के बिना यह आपके बिल में नहीं जुड़ता। स्वीकृत कीजिए, चुनिए कि इसमें से आपको क्या चाहिए, या सौदे के पेज पर इस पर बात कीजिए।`,
            ja: `「${name}」について、合意した額より最大${more}の追加をお願いしています。あなたの署名がなければ、請求には加わりません。取引のページで、承認する、必要な分だけを選ぶ、または話し合うことができます。`
          }
        },
        intent: 'consent',
        metadata: { type: 'dealEditToSign', url: `/deals/${recipe.sheirutId}`, priority: 'high' }
      },
      { recipients, projectId: recipe.projectId },
      { data: { sheirutId: recipe.sheirutId } },
      context
    );
  } catch (err) {
    console.warn('[dealEdit] the customer was not notified of the recipe:', err);
  }
}

/**
 * The extra signers of a version on a deal mission: its customers, when it raises her part
 * of an at-cost deal. On a fixed price nobody besides the rikma signs, and an applied
 * version still carries the line along.
 */
export function signersFromDeal(run: QidRunner, deal: MissionDeal): DealSigners {
  return {
    deal,
    ids: deal.clientIds,
    needed: (round: ArchRound) => deal.track === 'atCost' && round.mode === 'keep' && raisesPart(round, deal),
    onApplied: async (round: ArchRound) => {
      if (round.mode !== 'keep') return;
      await syncDealLine(run, deal, round);
      // The part's ceiling moved: hours the rikma approved above the old one, held for her
      // signature, are filed up to the new one (docs/inprogress/PLAN_DEAL_PRICING_TRACKS.md §3.2).
      await releaseHeldHours(run, deal.missionId);
    }
  };
}

/** For the archive machinery: who besides the rikma signs this decision (null = nobody). */
export function dealSignersFor(run: QidRunner): ExtraSignersFor {
  return async (decision: ObjectChangeDecision) => {
    if (decision.kind !== 'editObject' && decision.kind !== 'archiveObject') return null;
    if (decision.targetKind === 'matanot' && decision.targetId) {
      if (!decision.rounds.some((r) => r.bom?.length)) return null;
      return signersFromProductDeals(run, await loadProductDeals(run, decision.targetId), decision.targetName);
    }
    if (decision.targetKind !== 'missionInProgress' || !decision.targetId) return null;
    const deal = await loadMissionDeal(run, decision.targetId);
    return deal ? signersFromDeal(run, deal) : null;
  };
}

/**
 * Tell the deal's customers a version on the table raises their part and waits for their
 * signature. Best-effort: the proposal stands either way, and the deal page lists it.
 */
export async function notifyDealClientsOfEdit(
  notifier: any,
  context: any,
  deal: MissionDeal,
  round: { hm?: number | null; price?: number | null }
): Promise<void> {
  const recipients = deal.clientIds.filter((c) => c !== String(context?.userId ?? ''));
  if (!notifier || recipients.length === 0) return;
  const more = raiseBy(round, deal);
  const name = deal.missionName;
  try {
    await notifier.notify(
      {
        recipients: { type: 'specificUsers', config: { userIdsParam: 'recipients' } },
        templates: {
          title: {
            he: 'בקשה לשעות נוספות בעסקה שלך',
            en: 'A request for more hours on your deal',
            ar: 'طلب ساعات إضافية في صفقتك',
            ru: 'Запрос на дополнительные часы в вашей сделке',
            es: 'Una solicitud de más horas en tu trato',
            fr: 'Une demande d’heures supplémentaires sur votre accord',
            zh: '您的交易收到一项增加工时的请求',
            hi: 'आपके सौदे पर और घंटों का अनुरोध',
            ja: '取引の時間を増やす依頼'
          },
          body: {
            he: `ב"${name}" מבקשים עד ${more} יותר ממה שסוכם. בלי החתימה שלך זה לא נכנס לחשבון. אפשר לאשר, להציע שעות או תעריף אחרים, או לדבר על זה בעמוד העסקה.`,
            en: `"${name}" asks for up to ${more} more than agreed. Without your signature it is not added to your bill. Approve, propose other hours or another rate, or talk it over on the deal page.`,
            ar: `في "${name}" يُطلب حتى ${more} أكثر مما اتُّفق عليه. بدون توقيعك لا يُضاف إلى حسابك. وافق، أو اقترح ساعات أو سعرًا آخر، أو ناقش ذلك في صفحة الصفقة.`,
            ru: `В «${name}» просят до ${more} сверх согласованного. Без вашей подписи это не добавится к счёту. Одобрите, предложите другие часы или ставку или обсудите на странице сделки.`,
            es: `En «${name}» se piden hasta ${more} más de lo acordado. Sin tu firma no se suma a tu cuenta. Apruébalo, propón otras horas u otra tarifa, o conversa en la página del trato.`,
            fr: `« ${name} » demande jusqu’à ${more} de plus que convenu. Sans votre signature, cela ne s’ajoute pas à votre facture. Approuvez, proposez d’autres heures ou un autre tarif, ou discutez-en sur la page de l’accord.`,
            zh: `"${name}" 请求比约定多出最多 ${more}。没有您的签署，这部分不会计入您的账单。您可以批准、提出其他工时或费率，或在交易页面上商量。`,
            hi: `"${name}" में तय से ${more} तक अधिक माँगा गया है। आपके हस्ताक्षर के बिना यह आपके बिल में नहीं जुड़ता। स्वीकृत कीजिए, दूसरे घंटे या दूसरी दर प्रस्तावित कीजिए, या सौदे के पेज पर इस पर बात कीजिए।`,
            ja: `「${name}」について、合意した額より最大${more}の追加をお願いしています。あなたの署名がなければ、請求には加わりません。取引のページで、承認する、別の時間や単価を提案する、または話し合うことができます。`
          }
        },
        // Her signature is awaited — her silence is not her yes.
        intent: 'consent',
        metadata: { type: 'dealEditToSign', url: `/deals/${deal.sheirutId}`, priority: 'high' }
      },
      { recipients, projectId: deal.projectId },
      { data: { missionId: deal.missionId, sheirutId: deal.sheirutId } },
      context
    );
  } catch (err) {
    console.warn('[dealEdit] the customer was not notified:', err);
  }
}
