<script module>
  // Automatic finiapruval close after timegrama deadline passes

  import { SendToAdmin } from '$lib/server/sendToAdmin.js';
  // Server-only secret — this module is imported only by timegrama/+server.js.
  import { env } from '$env/dynamic/private';
  import { pickRateRow, resolveRate, rowRate } from '$lib/timers/rate.js';
  import { standingVotes } from '$lib/finiapruval/rounds.js';
  import { isHoursApproval } from '$lib/finiapruval/kind.js';
  import { tellMatured } from '$lib/server/notifications/matured';
  import {
    finiapprovalMatured,
    overrunAwaitsCustomer,
    overrunHeldForProvider
  } from '$lib/server/notifications/maturedNotices';
  import { strapiClient } from '$lib/server/actions';
  import { execFromAdmin } from '$lib/server/archive/exec.js';
  import { askCustomerForOverrun, capApproval } from '$lib/server/sheirut/overCap.js';

  // Free-text the user typed (`why`, `missname`) goes into an inline mutation
  // string, so it has to be escaped. An unescaped quote or newline breaks the
  // whole mutation — and because the input never changes, the retry breaks
  // again every hour, forever. Same helper decision.svelte:17 already makes.
  function gqlStr(s) {
    return JSON.stringify(String(s ?? ''));
  }

  /** Close the clock. Every path that decides not to act ends here. */
  async function markDone(taid, why) {
    try {
      await SendToAdmin(
        `mutation { updateTimegrama(id: ${taid}, data: { done: true }) { data { id } } }`,
        env.ADMINMONTHER
      );
      console.log(`[timegrama/finiapp] closed #${taid} — ${why}`);
    } catch (e) {
      console.error('[timegrama/finiapp] markDone failed:', e);
    }
  }

  export async function finiapp(id, taid, fetch) {
    console.log('finiapp auto-close', id);
    const d = new Date();

    // Fetch finiapruval with all data needed to decide close path
    const qu = `{ finiapruval(id: ${id}) { data { id attributes {
      archived isTimerSave noofhours missname why iskvua month perhour
      timer { data { id attributes { rate } } }
      vots { what order users_permissions_user { data { id } } }
      mesimabetahalich { data { id attributes {
        perhour totalHoursSaved
        mission { data { id } }
        project { data { id attributes { user_1s { data { id } } } } }
        finnished_missions(filters: { isNotFinished: { eq: true } }) {
          data { id attributes { noofhours perhour } }
        }
      }}}
      project { data { id } }
      users_permissions_user { data { id } }
      what { data { id } }
    }}}}`;

    try {
      const res = await SendToAdmin(qu, env.ADMINMONTHER);
      if (!res?.data?.finiapruval?.data) return markDone(taid, `finiapruval ${id} not found`);

      const fini = res.data.finiapruval.data;
      const fa = fini.attributes;

      // Already resolved by an explicit vote. Nothing left to mature — this is
      // how tg#127 sat in the queue for 522 days.
      if (fa.archived) return markDone(taid, `finiapruval ${id} already archived`);

      // Silence matures the version on the table — the standing round. A counter
      // (src/lib/finiapruval/rounds.ts) moves the claim to a newer round with a
      // fresh clock, so a "no" cast on an older version is history and blocks
      // nothing; only an objection on the standing version itself still does.
      const vots = fa.vots ?? [];
      const hasNo = standingVotes(vots).some(v => v.what === false);
      if (hasNo) {
        // An objection is an answer, and the window it had is over. The clock
        // has nothing more to do; a counter on top of it opens a fresh one.
        return markDone(taid, `finiapruval ${id} has a negative vote`);
      }

      // Hours (a timer save, a month) bank and leave the mission running; only a
      // finish approval closes it. An hours approval from before `isTimerSave`
      // existed is still hours ($lib/finiapruval/kind.ts).
      const isTimerSave = isHoursApproval(fa);

      // Any relation can come back empty: its target was deleted, or an older
      // flow never set it. Reading `.data.id` straight off one threw a TypeError
      // on every run, so the clock never closed and was retried every ten
      // minutes for good (finiapruval 129, December 2026). Read each one with
      // care; the rikma can also be reached through the mission.
      const mba = fa.mesimabetahalich?.data;
      if (!mba) return markDone(taid, `finiapruval ${id} has no mission in progress`);
      const mbaa = mba.attributes ?? {};
      const projectId = fa.project?.data?.id ?? mbaa.project?.data?.id ?? null;
      const userId = fa.users_permissions_user?.data?.id ?? null;
      const missionId = mbaa.mission?.data?.id ?? null;
      if (projectId == null || userId == null) {
        // Without the rikma or the member the hours cannot be credited to anyone.
        // Silence cannot mature it, so the clock closes; the approval itself is
        // left exactly as it was, still open to an explicit vote.
        console.error('[timegrama/finiapp] approval has no rikma or no member — not matured:', {
          finiapruvalId: id,
          projectId,
          userId
        });
        return markDone(taid, `finiapruval ${id} has no ${projectId == null ? 'rikma' : 'member'}`);
      }
      const noofhours = fa.noofhours ?? 0;
      // The rate the hours were worked at, not the mission's value now — the
      // whole reason silence-maturation can fire months later
      // (src/lib/timers/rate.ts).
      const perhour = resolveRate(fa.perhour, fa.timer?.data?.attributes?.rate, mbaa.perhour);
      const fmRows = (mbaa.finnished_missions?.data ?? []).map((fm) => ({
        id: String(fm.id),
        noofhours: Number(fm.attributes?.noofhours ?? 0),
        perhour: fm.attributes?.perhour == null ? null : Number(fm.attributes.perhour)
      }));

      // A part of a customer's wish deal has a ceiling: the rikma's silence matures only
      // what fits under the price she agreed. The rest stays on the approval, held for her
      // (docs/inprogress/PLAN_DEAL_PRICING_TRACKS.md §3.2, $lib/server/sheirut/overCap) — the same
      // rule as closeFiniapruval, its explicit-vote twin. A deal that cannot be read must
      // not pass for "no customer": the clock stays open and the next run retries.
      let capped = null;
      try {
        capped = await capApproval((qid, vars) => strapiClient.execute(qid, vars), mba.id, noofhours, perhour);
      } catch (e) {
        console.error('[timegrama/finiapp] could not read the deal behind this approval — clock left OPEN for retry:', {
          finiapruvalId: id,
          error: e
        });
        return;
      }
      const heldHours = capped ? capped.split.overHours : 0;
      const fileNow = capped ? capped.split.inHours : noofhours;

      let finnishedMissionMutation = '';
      // A row with no mission is still the member's hours; leave the link out
      // rather than write `mission: "null"`.
      const missionField = missionId != null ? `mission: "${missionId}",` : '';

      if (isTimerSave && fileNow <= 0) {
        // Every hour of it waits above the ceiling: the books do not move.
        finnishedMissionMutation = '';
      } else if (isTimerSave) {
        // Timer save: accumulate into the active FinnishedMission of this rate era
        const targetRow = pickRateRow(fmRows, perhour);
        const existingFm = targetRow
          ? mbaa.finnished_missions?.data?.find((fm) => String(fm.id) === targetRow.id)
          : null;

        if (existingFm && targetRow) {
          const newHours = (existingFm.attributes.noofhours ?? 0) + fileNow;
          finnishedMissionMutation = `
            updateFinnishedMission(id: "${existingFm.id}", data: {
              noofhours: ${newHours},
              total: ${newHours * rowRate(targetRow, perhour)}
            }) { data { id } }
            updateMesimabetahalich(id: "${mba.id}", data: {
              totalHoursSaved: ${(mbaa.totalHoursSaved ?? 0) + fileNow}
            }) { data { id } }
          `;
        } else {
          finnishedMissionMutation = `
            createFinnishedMission(data: {
              missionName: ${gqlStr(fa.missname)},
              why: ${gqlStr(fa.why ?? 'timer save')},
              noofhours: ${fileNow},
              mesimabetahalich: "${mba.id}",
              ${missionField}
              perhour: ${perhour},
              total: ${fileNow * perhour},
              project: "${projectId}",
              users_permissions_user: "${userId}",
              isNotFinished: true,
              isFinished: false,
              publishedAt: "${d.toISOString()}"
            }) { data { id } }
            updateMesimabetahalich(id: "${mba.id}", data: {
              totalHoursSaved: ${(mbaa.totalHoursSaved ?? 0) + fileNow}
            }) { data { id } }
          `;
        }
      } else if (heldHours > 0 && fileNow <= 0) {
        // A finish whose every hour waits above the ceiling: the claim "this is done"
        // stands, the hours do not — no empty row, they are written when she signs.
        finnishedMissionMutation = `
          updateMesimabetahalich(id: "${mba.id}", data: { finnished: true, forappruval: false }) { data { id } }
        `;
      } else {
        // Mission completion: create the final FinnishedMission + mark the
        // mission done — `finnished: true` is what takes it off every board.
        // The maturation before 140.2 (2026-05-07) created the row and archived
        // the approval but never set it, so those missions stayed "in progress"
        // with their finish already approved. Only the hours this completion adds — the accumulated
        // rows from the timer saves are still on the books and still counted,
        // so writing the running total here counted the whole history twice in
        // every percentage the rikma has (docs/inprogress/FIXES.md §5). Same rule as
        // closeFiniapruval.ts, which is the explicit-vote twin of this path.
        finnishedMissionMutation = `
          createFinnishedMission(data: {
            missionName: ${gqlStr(fa.missname)},
            why: ${gqlStr(fa.why ?? '')},
            noofhours: ${fileNow},
            mesimabetahalich: "${mba.id}",
            ${missionField}
            perhour: ${perhour},
            total: ${fileNow * perhour},
            project: "${projectId}",
            users_permissions_user: "${userId}",
            isFinished: true,
            finiapruvals: "${id}",
            publishedAt: "${d.toISOString()}"
          }) { data { id } }
          updateMesimabetahalich(id: "${mba.id}", data: { finnished: true, forappruval: false }) { data { id } }
        `;
      }

      const closeMutation = `mutation {
        ${finnishedMissionMutation}
        updateFiniapruval(id: "${id}", data: ${heldHours > 0 ? `{ noofhours: ${heldHours} }` : '{ archived: true }'}) { data { id } }
        updateTimegrama(id: ${taid}, data: { done: true }) { data { id } }
      }`;

      const res2 = await SendToAdmin(closeMutation, env.ADMINMONTHER);
      console.log('finiapp close result', res2);
      if (res2?.data) {
        // Silence did this — tell the rikma, as the explicit vote does (N5).
        await tellMatured(
          finiapprovalMatured({ projectId, name: fa.missname ?? '', hours: fileNow, isHours: isTimerSave }),
          fetch
        );
        if (capped && heldHours > 0) {
          // The rest is hers to answer: ask her, and tell the provider their hours wait.
          await askCustomerForOverrun(execFromAdmin(SendToAdmin, env.ADMINMONTHER), capped.deal, capped.split, String(userId)).catch(
            (e) => console.error('[timegrama/finiapp] hours held for the customer, but the request to her was not opened:', e)
          );
          await tellMatured(
            [
              overrunAwaitsCustomer({
                sheirutId: capped.deal.sheirutId,
                missionName: capped.deal.missionName,
                hours: heldHours,
                amount: capped.split.overValue,
                clientIds: capped.deal.clientIds
              }),
              overrunHeldForProvider({
                projectId: capped.deal.projectId,
                sheirutId: capped.deal.sheirutId,
                missionName: capped.deal.missionName,
                hours: heldHours,
                providerId: capped.deal.providerId
              })
            ],
            fetch
          );
        }
        return 'sucsses' + id;
      }

    } catch (e) {
      console.error('finiapp error', e);
    }
  }
</script>
