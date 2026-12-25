<script module>
  import { SendToAdmin } from '$lib/server/sendToAdmin.js';
  // Server-only secret — this module is imported only by timegrama/+server.js.
  import { env } from '$env/dynamic/private';
  import { execFromAdmin } from '$lib/server/archive/exec.js';
  import { fetchObjectChangeDecision, standingOrder, standingRound } from '$lib/server/archive/read.js';
  import { applyStandingVersion, requiredSigners } from '$lib/server/archive/vote.js';
  import { tellRateFlush } from '$lib/server/timers/rateFlushNotice.js';
  import { rateFlushScopes } from '$lib/server/timers/flushRateChange.js';
  import { strapiClient } from '$lib/server/actions';
  import { moveStock } from '$lib/shop/stock.js';
  import { readStockFlags, writeStock } from '$lib/server/shop/stockFlags.js';
  import { applyIdentityDecision } from '$lib/server/rikmaIdentity/identity.js';
  import { applySplitRuleDecision } from '$lib/server/haluka/splitSchedule';
  import { applyPluginDecision } from '$lib/server/plugins/installs';
  import { settleQuestion } from '$lib/server/decision/question';
  import { applyEventDecision } from '$lib/server/events/publish';
  import { dealSignersFor } from '$lib/server/sheirut/dealEdit.js';
  import { clientsPendingOn } from '$lib/sheirut/dealEdit.js';
  import {
    applyStandingStipend,
    fetchStipendDecision,
    funderHasSigned
  } from '$lib/server/stipend/apply.js';
  import { decisionToAmend, amendToStrapiWrite } from '$lib/consent/specs/projectAmend';
  import { standingVerdict } from '$lib/decision/rounds';
  import { tellMatured } from '$lib/server/notifications/matured';
  import { matureRuleDecision } from '$lib/server/fulfillment/consent';
  import { matureDealReceipt } from '$lib/server/deal/receipt';
  import { applyPlaybookDecision } from '$lib/server/playbooks/store';
  import { applyStandingPromoDecision, fetchPromoDecision } from '$lib/server/promotions/decision';
  import {
    decisionAwaitsCustomer,
    decisionAwaitsOwner,
    fulfillmentRuleMatured,
    dealReceiptMatured,
    objectChangeApplied,
    questionMatured,
    rikmaDecisionApplied,
    saleClaimMatured,
    stakeApplied,
    stipendApplied,
    stipendAwaitsFunder
  } from '$lib/server/notifications/maturedNotices';
  import { fetchStakeDecision, stakeParties } from '$lib/server/stake/decision';
  import { applyStandingStake, StakeCycleError } from '$lib/server/stake/apply';

  // GraphQL string-literal escaping for values interpolated into an inline
  // (non-parameterized) query — SendToAdmin takes a raw query string, no
  // separate variables map, so every free-text field must be hand-escaped.
  function gqlStr(s) {
    return JSON.stringify(String(s ?? ''));
  }

  // Silence-as-consent maturation for the rest of the Decision kinds (pic,
  // name, pubdes, prides, newFlink, newWlink, timtoM, vallueadd/les — the
  // same kinds voteOnDecision.ts applies on full-member consensus). Here the
  // bar is lower: if at least one member approved and nobody explicitly
  // voted no, restime silence from the rest counts as consent. Mirrors the
  // consensus branch of src/lib/server/actions/configs/voteOnDecision.ts so
  // a timed-out approval has the same effect as an explicit unanimous vote.
  // Returns the notice the rikma is told with.
  async function applyDecisionKind(decisionId, a) {
    const projectId = a.projects?.data?.[0]?.id;
    let notice = rikmaDecisionApplied({ projectId, decisionId, decisionName: a.decisionName });
    if (!projectId) {
      console.warn(`[timegrama/decision] decision ${decisionId} has no linked project`);
    } else if (a.kind === 'address' || a.kind === 'look') {
      // PLAN_RIKMA_SUBDOMAINS — same applier as the unanimous-vote path in
      // voteOnDecision, so silence and consent cannot diverge. An address taken
      // meanwhile is refused there; the decision still closes below (a retry
      // would only fail again), and the members propose another.
      const run = (qid, vars) => strapiClient.execute(qid, vars);
      try {
        await applyIdentityDecision({ read: run, write: run }, String(decisionId), String(projectId));
      } catch (e) {
        console.error('[timegrama/decision] identity proposal matured but was not applied:', {
          decisionId,
          kind: a.kind,
          error: e
        });
      }
    } else if (a.kind === 'playbook') {
      // PLAN_AGENT_WORK AW2 — the same applier as the unanimous-vote path.
      try {
        const out = await applyPlaybookDecision((qid, vars) => strapiClient.execute(qid, vars), String(decisionId), String(projectId));
        if (!out.applied) console.warn('[timegrama/decision] playbook proposal matured but was not applied:', { decisionId, reason: 'reason' in out ? out.reason : undefined });
      } catch (e) {
        console.error('[timegrama/decision] playbook proposal matured but was not applied:', { decisionId, error: e });
      }
    } else if (a.kind === 'splitRule') {
      // PLAN_SPLIT_SCHEDULE §2.1 — the same applier as the unanimous-vote path.
      try {
        await applySplitRuleDecision((qid, vars) => strapiClient.execute(qid, vars), String(decisionId), String(projectId));
      } catch (e) {
        console.error('[timegrama/decision] split rule matured but was not applied:', { decisionId, error: e });
      }
    } else if (a.kind === 'plugin') {
      // PLAN_PLUGINS — the same applier as the unanimous-vote path.
      try {
        await applyPluginDecision((qid, vars) => strapiClient.execute(qid, vars), String(decisionId), String(projectId));
      } catch (e) {
        console.error('[timegrama/decision] tools proposal matured but was not applied:', { decisionId, error: e });
      }
    } else if (a.kind === 'question') {
      // What a member, a tool or a connected site asked — the same way back as the unanimous-vote path.
      try {
        const decided = await settleQuestion((qid, vars) => strapiClient.execute(qid, vars), String(decisionId), String(projectId), 'silence');
        notice = questionMatured({ projectId, decisionId, decided });
      } catch (e) {
        console.error('[timegrama/decision] question matured, but the asker was not told:', { decisionId, error: e });
      }
    } else if (a.kind === 'event') {
      // PLAN_EVENTS_WEBINARS — the same applier as the unanimous-vote path.
      try {
        await applyEventDecision((qid, vars) => strapiClient.execute(qid, vars), String(decisionId), String(projectId));
      } catch (e) {
        console.error('[timegrama/decision] event proposal matured but was not published:', { decisionId, error: e });
      }
    } else {
      // Every other settings kind: the one mapping voteOnDecision uses too
      // ($lib/consent/specs/projectAmend), written through the qid with
      // variables — no hand-escaped inline GraphQL, and enums stay enums.
      let currentValueIds;
      if (a.kind === 'vallueadd' || a.kind === 'vallueles') {
        const projRes = await SendToAdmin(
          `{ project(id: ${projectId}) { data { attributes { vallues { data { id } } } } } }`,
          env.ADMINMONTHER
        );
        currentValueIds = (projRes?.data?.project?.data?.attributes?.vallues?.data ?? []).map((v) => String(v.id));
      }
      const amend = decisionToAmend(a.kind, a, { currentValueIds });
      const write = amend ? amendToStrapiWrite(String(projectId), amend, new Date().toISOString()) : null;
      if (write) await strapiClient.execute(write.qid, write.vars);
    }

    await SendToAdmin(
      `mutation { updateDecision(id: ${decisionId}, data: { archived: true }) { data { id } } }`,
      env.ADMINMONTHER
    );
    return notice;
  }

  export async function Decision(id, taid, fetch, scopes = []) {
    async function markDone() {
      try {
        await SendToAdmin(
          `mutation { updateTimegrama(id: ${taid}, data: { done: true }) { data { id } } }`,
          env.ADMINMONTHER
        );
      } catch (e) {
        console.error('[timegrama/decision] markDone failed:', e);
      }
    }

    try {
      const q = `{
        decision(id: ${id}) { data { id attributes {
          kind archived decisionName
          negom { hm price kindOf sqadualed sqadualedf }
          sale { data { id attributes {
            in unit date startDate finishDate
            users_permissions_user { data { id } }
            reporter { data { id } }
            matanot { data { id attributes { quant } } }
          } } }
          projects { data { id } }
          vots { what ide order users_permissions_user { data { id } } }
          newpic { data { id } }
          newname
          newpubdes
          newprides
          newFlink
          newWlink
          timtoM
          newCodeLicense
          newCodeLicenseYears
          valluesadd { data { id } }
          valluesles { data { id } }
        } } }
      }`;
      const res = await SendToAdmin(q, env.ADMINMONTHER);
      const d = res?.data?.decision?.data;
      if (!d) {
        console.warn(`[timegrama/decision] decision ${id} not found`);
        return markDone();
      }
      const a = d.attributes || {};
      if (a.archived) return markDone();

      // An automation rule nobody answered within restime (PLAN_SHOP_OPERATIONS
      // §2.3, A2): silence is consent for everyone the round asked. Its own
      // reader — the rule and its targets live on the step, not on the Decision.
      if (a.kind === 'fulfillmentRule') {
        try {
          const out = await matureRuleDecision((qid, vars) => strapiClient.execute(qid, vars), String(id));
          if (out.outcome === 'matured') {
            await tellMatured(
              fulfillmentRuleMatured({
                projectId: out.projectId,
                name: out.stepName,
                agreedIds: out.agreedBySilence,
                proposerId: out.proposerId,
                live: out.live
              }),
              fetch
            );
          }
        } catch (e) {
          // Left open: the next run retries rather than losing the consent.
          console.error(`[timegrama/decision] fulfillmentRule ${id} failed — clock left open:`, e);
          return;
        }
        return markDone();
      }

      // A fixed-price deal's delivery nobody answered within restime (PLAN_DEAL_PRICING_TRACKS
      // P6): her silence is her receipt. A list of defects on the table matures nothing.
      if (a.kind === 'dealReceipt') {
        try {
          const out = await matureDealReceipt((qid, vars) => strapiClient.execute(qid, vars), String(id));
          if (out.outcome === 'received') {
            await tellMatured(dealReceiptMatured(out), fetch);
          }
        } catch (e) {
          console.error(`[timegrama/decision] dealReceipt ${id} failed — clock left open:`, e);
          return;
        }
        return markDone();
      }

      // A promotion, or the envelope, nobody answered within restime
      // (PLAN_SHOP_PROMOTIONS §3.3): the version on the table is approved —
      // the same applier as the last signature, so the two cannot differ. A
      // promotion approved after its start begins now; its end does not move.
      if (a.kind === 'promotion' || a.kind === 'promoPolicy') {
        const exec = execFromAdmin(SendToAdmin, env.ADMINMONTHER);
        try {
          const decision = await fetchPromoDecision(exec, String(id));
          if (!decision || decision.archived) return markDone();
          await applyStandingPromoDecision(exec, decision);
          await tellMatured(
            rikmaDecisionApplied({ projectId: decision.projectId, decisionId: id, decisionName: decision.decisionName }),
            fetch
          );
        } catch (e) {
          // Left open: a standing version the machine could not write is still standing.
          console.error(`[timegrama/decision] ${a.kind} ${id} failed — clock left OPEN for retry:`, e);
          return;
        }
        return markDone();
      }

      // Archive/edit proposals mature on silence exactly the way they mature
      // on a unanimous vote — same applyStandingVersion, so the two routes
      // cannot produce different outcomes. Whatever version is on the table
      // when the clock runs out is the one that takes effect.
      if (a.kind === 'archiveObject' || a.kind === 'editObject') {
        const exec = execFromAdmin(SendToAdmin, env.ADMINMONTHER);
        const decision = await fetchObjectChangeDecision(exec, String(id));
        if (!decision) {
          console.warn(`[timegrama/decision] archive decision ${id} could not be read`);
          return markDone();
        }

        // A version that raises a part of a customer's deal needs her signature: the
        // members' silence is theirs, hers is not (C-14, $lib/server/sheirut/dealEdit — the
        // same rule as a stipend's funder below). Without it the clock simply ends and the
        // version waits for her; once she signs, it applies. A deal that cannot be read must
        // not pass for "no customer", so the clock stays open and the next run retries.
        let extra = null;
        try {
          extra = await dealSignersFor((qid, vars) => strapiClient.execute(qid, vars))(decision);
        } catch (e) {
          console.error('[timegrama/decision] could not read the deal behind this proposal — clock left OPEN for retry:', {
            decisionId: id,
            error: e
          });
          return;
        }
        const round = standingRound(decision);
        const pendingSigners = clientsPendingOn(decision.vots, standingOrder(decision), requiredSigners(extra, round));
        const pendingOwners = pendingSigners.filter((u) => decision.memberIds.includes(String(u)));
        const pendingClients = pendingSigners.filter((u) => !decision.memberIds.includes(String(u)));
        if (pendingOwners.length > 0) {
          await tellMatured(
            decisionAwaitsOwner({
              projectId: decision.projectId,
              decisionId: id,
              decisionName: decision.decisionName,
              ownerIds: pendingOwners
            }),
            fetch
          );
        }
        if (pendingSigners.length > 0 && pendingClients.length === 0) return markDone();
        if (pendingClients.length > 0) {
          console.log('[timegrama/decision] the rikma matured on silence; the version waits for the customer', {
            decisionId: id
          });
          // The members' silence is done; hers is not consent — ask her (N5).
          await tellMatured(
            decisionAwaitsCustomer({
              projectId: decision.projectId,
              decisionName: decision.decisionName,
              clientIds: pendingClients
            }),
            fetch
          );
          return markDone();
        }

        try {
          const applied = await applyStandingVersion(exec, decision);
          // A new hourly value closed the owner's running timer: tell their tab.
          for (const sc of rateFlushScopes(applied.rateFlush)) if (!scopes.includes(sc)) scopes.push(sc);
          if (extra?.onApplied) {
            await extra.onApplied(round).catch((e) =>
              console.error('[timegrama/decision] applied, but the deal did not follow:', { decisionId: id, error: e })
            );
          }
          // …and the hours it held are a vote of their own now: ask whoever votes.
          await tellRateFlush(exec, applied.rateFlush, fetch);
          console.log('[timegrama/decision] archive proposal matured on silence', {
            decisionId: id,
            lifecycle: applied.lifecycle,
            membershipEnded: applied.membershipEnded ?? null
          });
          // Silence did this — tell the rikma, and whoever's membership ended with it (N5).
          await tellMatured(
            objectChangeApplied({
              projectId: decision.projectId,
              decisionId: id,
              decisionName: decision.decisionName,
              effectiveFrom: applied.effectiveFrom ?? null,
              endedMemberId: applied.membershipEnded?.userId ?? null
            }),
            fetch
          );
        } catch (e) {
          // Same rule as the stipend branch below: a proposal that failed to
          // apply is still standing, so the clock stays open and the next run
          // retries rather than discarding it (docs/inprogress/FIXES.md §1).
          console.error(
            '[timegrama/decision] archive maturation failed — clock left OPEN for retry:',
            { decisionId: id, kind: a.kind, error: e }
          );
          return;
        }
        // applyStandingVersion closes the decision and its own timegrama; this
        // is the belt-and-braces for the case where that write failed.
        return markDone();
      }

      // A stipend proposal matures on silence into exactly what a unanimous
      // signature would have produced — same applyStandingStipend, so "everyone
      // agreed" and "nobody objected in time" cannot diverge (PLAN_STIPEND §5).
      //
      // With one exception, and it is the whole point of the exception: the
      // **funder** has to have signed. Everyone else's silence is consent to
      // being diluted; the funder's silence would be consent to paying money
      // out of their own pocket, which nobody gives by saying nothing. When
      // they have not signed, the clock simply ends — the proposal stays open,
      // waiting for an explicit signature that only they can give.
      if (a.kind === 'stipendProgram' || a.kind === 'stipendPledge') {
        const exec = execFromAdmin(SendToAdmin, env.ADMINMONTHER);
        const decision = await fetchStipendDecision(exec, String(id));
        if (!decision) {
          console.warn(`[timegrama/decision] stipend decision ${id} could not be read`);
          return markDone();
        }
        if (!funderHasSigned(decision)) {
          console.log(
            '[timegrama/decision] stipend restime ran out but the funder never signed — left open',
            { decisionId: id, kind: a.kind, funderId: decision.funderId }
          );
          // Everyone else's silence counted; the funder's would be paying by saying nothing (N5).
          await tellMatured(
            stipendAwaitsFunder({
              projectId: decision.projectId,
              decisionName: decision.decisionName,
              funderId: decision.funderId
            }),
            fetch
          );
          return markDone();
        }
        try {
          const applied = await applyStandingStipend(exec, decision);
          console.log('[timegrama/decision] stipend proposal matured on silence', {
            decisionId: id,
            kind: applied.kind,
            pledgeId: applied.pledgeId,
            programId: applied.programId
          });
          await tellMatured(stipendApplied({ projectId: decision.projectId, decisionName: decision.decisionName }), fetch);
        } catch (e) {
          // Do **not** close the clock. A failed maturation is not "nothing to
          // act on" — it is a standing proposal that both sides agreed to and
          // the machine could not write down, and closing the clock discards
          // it with no way back. This is not hypothetical: the service token
          // was missing `update` on stipend-pledge/stipend-program, every
          // silence maturation threw `Forbidden access`, and every unanswered
          // stipend proposal died here in silence. Leaving the row open means
          // the next hourly run retries, and a permanently failing one stays
          // visible in the queue instead of vanishing (docs/inprogress/FIXES.md §1).
          console.error(
            '[timegrama/decision] stipend maturation failed — clock left OPEN for retry:',
            { decisionId: id, kind: a.kind, error: e }
          );
          return;
        }
        return markDone();
      }

      // A rikma entering another as a partner (PLAN_RIKMA_AS_PARTNER §2.2)
      // matures on silence into exactly what the last signature would have
      // produced — the same applyStandingStake. The proposer always signed
      // round 1 and a counter-proposer signs their own round, so the standing
      // round always carries at least one explicit yes.
      if (a.kind === 'rikmaStake') {
        const exec = execFromAdmin(SendToAdmin, env.ADMINMONTHER);
        const decision = await fetchStakeDecision(exec, String(id));
        if (!decision) {
          console.warn(`[timegrama/decision] stake decision ${id} could not be read`);
          return markDone();
        }
        try {
          const applied = await applyStandingStake(exec, decision);
          console.log('[timegrama/decision] rikma stake matured on silence', { decisionId: id, ...applied });
          const parties = await stakeParties(exec, decision.hostId, decision.partnerId).catch(() => null);
          if (parties) {
            await tellMatured(
              stakeApplied({
                projectId: decision.hostId,
                decisionId: id,
                decisionName: decision.decisionName,
                signerIds: parties.signers.map((s) => s.userId)
              }),
              fetch
            );
          }
        } catch (e) {
          if (e instanceof StakeCycleError) {
            // The reverse stake matured first; this one can never apply. Close it.
            console.warn('[timegrama/decision] rikma stake would close a cycle — closed without applying', { decisionId: id });
            await SendToAdmin(
              `mutation { updateDecision(id: ${id}, data: { archived: true }) { data { id } } }`,
              env.ADMINMONTHER
            ).catch(() => {});
            return markDone();
          }
          // Left open for the next hourly run, like a failed stipend maturation.
          console.error('[timegrama/decision] rikma stake maturation failed — clock left OPEN for retry:', { decisionId: id, error: e });
          return;
        }
        return markDone();
      }

      // Non-saleClaim kinds: the *standing round* matures ($lib/decision/rounds).
      // A yes on it and no objection to it is enough — the rest of the rikma
      // is silently consenting once restime runs out. An objection on the
      // standing round is an answer, not a veto: the clock closes but the
      // Decision stays open, and a counter-proposal (counterDecision) opens the
      // next round with a fresh clock. An objection to an earlier version
      // does not hold against the one on the table now.
      if (a.kind !== 'saleClaim') {
        if (standingVerdict(a.vots || []) === 'apply') {
          await tellMatured(await applyDecisionKind(id, a), fetch);
        }
        return markDone();
      }

      // saleClaim maturation (PLAN_sale_holder_consent — phase 3). When the
      // claim is still open at restime expiry, the version currently on the
      // table (the last negom precision round, or the original sale values
      // for round 1) is auto-approved: applied to the Sale, stamped
      // confirmedBy:timeout, inventory reconciled if the quantity changed,
      // and the Decision archived.
      //
      // A counter-proposal resets the clock by closing the old timegrama and
      // opening a new one, so a fired-but-not-done timegrama always refers to
      // the still-standing version.
      const sale = a.sale?.data;
      if (!sale) return markDone();
      const sa = sale.attributes || {};
      const negom = a.negom || [];
      const last = negom.length > 0 ? negom[negom.length - 1] : null;

      // Resolve the standing version.
      const num = (x) => (x == null ? null : Number(x));
      let unit, total, startDate, finishDate;
      if (last) {
        unit = num(last.hm);
        const price = num(last.price);
        total = unit != null && price != null ? unit * price : num(sa.in);
        startDate = last.sqadualed ?? sa.startDate ?? null;
        finishDate = last.sqadualedf ?? sa.finishDate ?? null;
      } else {
        unit = num(sa.unit);
        total = num(sa.in);
        startDate = sa.startDate ?? null;
        finishDate = sa.finishDate ?? null;
      }

      const now = new Date().toISOString();
      const parts = [];
      if (total != null) parts.push(`in: ${total}`);
      if (unit != null) parts.push(`unit: ${unit}`);
      if (startDate) parts.push(`startDate: "${startDate}"`);
      if (finishDate) parts.push(`finishDate: "${finishDate}"`);
      parts.push('holderStatus: confirmed');
      parts.push('confirmedBy: timeout');
      parts.push(`holderDecidedAt: "${now}"`);

      await SendToAdmin(
        `mutation { updateSale(id: ${sale.id}, data: { ${parts.join(', ')} }) { data { id } } }`,
        env.ADMINMONTHER
      );

      // Reconcile inventory if the matured quantity differs from what was reserved.
      const matanot = sa.matanot?.data;
      const oldUnit = num(sa.unit);
      const curQuant = num(matanot?.attributes?.quant);
      if (matanot?.id && unit != null && oldUnit != null && curQuant != null && unit !== oldUnit) {
        try {
          // "Unlimited" is the flag once deployed — a count of -1 is a queue of
          // one (§2.5, $lib/shop/stock.ts); the same reconcile as voteOnDecision.
          const stockRun = (qid, vars) => strapiClient.execute(qid, vars);
          const flags = await readStockFlags(stockRun, { productIds: [String(matanot.id)] });
          const fresh = flags.products.get(String(matanot.id));
          const next = moveStock({ quant: fresh?.quant ?? curQuant, unlimited: fresh?.unlimited ?? null }, oldUnit - unit);
          if (next) await writeStock(stockRun, { productId: String(matanot.id) }, next);
        } catch (e) {
          console.error('[timegrama/decision] inventory delta failed:', e);
        }
      }

      // Archive the Decision.
      await SendToAdmin(
        `mutation { updateDecision(id: ${id}, data: { archived: true }) { data { id } } }`,
        env.ADMINMONTHER
      );

      // A sale claim is bilateral: the reporter and the holder, nobody else (N5).
      await tellMatured(
        saleClaimMatured({
          projectId: a.projects?.data?.[0]?.id,
          holderId: sa.users_permissions_user?.data?.id,
          reporterId: sa.reporter?.data?.id
        }),
        fetch
      );

      await markDone();
    } catch (e) {
      console.error('[timegrama/decision] maturation failed:', e);
    }
  }
</script>
