<script module>
  import { SendToAdmin } from '$lib/server/sendToAdmin.js';
  // Server-only secret — this module is imported only by timegrama/+server.js.
  import { env } from '$env/dynamic/private';
  import { computeNegoGate, normId } from '$lib/server/nego/negoGate';
  import { acceptanceEffectAsAdmin } from '$lib/server/missions/headcountGate';
  import { shiftsEnabled } from '$lib/server/shifts/mode.js';
  import { asService } from '$lib/server/shifts/exec.js';
  import { commitmentForAsk, setMissionCommitment } from '$lib/server/shifts/store.js';
  import { strapiClient } from '$lib/server/actions';
  import { loadCandidacyDeal, fillOfferIntoDeal } from '$lib/server/deal/offerDeal';
  import { tellMatured } from '$lib/server/notifications/matured';
  import { askAccepted, askOfferLapsed } from '$lib/server/notifications/maturedNotices';
  import { settleOpenMissionBackfill } from '$lib/server/missions/settleMissionBackfill';
  import { baseAfterRound } from '$lib/missions/riskRate';
  import { touchDormancy } from '$lib/server/archive/dormancyClock.js';
  import { execFromAdmin } from '$lib/server/archive/exec.js';

  /** Admin qid runner for the deal of a candidacy (QA C-19). */
  const runAdmin = (qid, vars) => strapiClient.execute(qid, vars);

  export async function Ask(id, taid, fetch) {
    console.log(id, taid, 'ask compo started');
    let d = new Date();
    // Fetch the candidacy: vots (with order, for the round gate), the taker, the
    // project members, and the negotiation rounds (latest first) — everything the
    // shared bilateral gate needs.
    let qu = `{
  ask (id:${id}) {data{ id attributes{
    archived
    vots{what order users_permissions_user {data {id}}}
    project{data{id attributes{ user_1s{data{id}}}}}
    users_permissions_user{data{id attributes{username nameLatin nameArabic nameCyrillic nameHebrew}}}
    open_mission{data{id attributes{name isRishon rishon{data{id}}}}}
    negopendmissions(sort: "ordern:desc"){data{attributes{
      ordern proposedBy name descrip hearotMeyuchadot noofhours perhour baseRate date dates
      tafkidims{data{id}}
      acts{data{id}}
    }}}
}}}
 }`;
    try {
      let res = await SendToAdmin(qu, env.ADMINMONTHER).then((res) => (res = res));
      // The candidacy is gone. Nothing to mature, and no later run will change
      // that — tg#192 sat here for 286 days.
      if (res.data == null || res.data.ask?.data == null) {
        console.warn(`ask finalizer: ask ${id} no longer exists`);
        return markDone(taid);
      }
      const a = res.data.ask.data.attributes;

      // Already resolved → just close the timegrama.
      if (a.archived === true) {
        await markDone(taid);
        return;
      }

      const vots = (a.vots || []).map((v) => ({
        what: v.what,
        order: v.order,
        users_permissions_user: normId(v.users_permissions_user),
      }));
      const rounds = (a.negopendmissions?.data || []).map((r) => ({
        ordern: r.attributes?.ordern,
        proposedBy: r.attributes?.proposedBy,
      }));
      const takerId = normId(a.users_permissions_user);
      const memberIds = (a.project?.data?.attributes?.user_1s?.data || []).map((m) => String(m.id));

      // Assigned offer (createMission branch 2): a member created this Ask ON
      // the taker's behalf (open_mission.isRishon). The taker never applied, so
      // their silence is NOT consent — the mission must not be registered under
      // their name without an explicit yes (or their own counter round).
      const omMeta = a.open_mission?.data?.attributes ?? null;
      const assignedOffer = omMeta?.isRishon === true;

      // A gap of a customer's deal: she signs what she pays for (QA C-19). A read
      // error throws into the catch below and the clock is retried, never matured blind.
      const offerDeal = await loadCandidacyDeal(runAdmin, 'ask', String(id));
      const gate = computeNegoGate({
        rounds,
        vots,
        takerId,
        memberIds,
        takerApplied: !assignedOffer,
        clientIds: offerDeal?.clientIds ?? [],
      });
      if (!gate.approvable) {
        if (assignedOffer && !gate.takerYes) {
          // The invited member never consented within the restime: the mission
          // is not registered under their name; re-open the OpenMission so the
          // rikma can look for someone else, and archive this invitation.
          console.log('ask finalizer: assigned offer expired without consent, reopening', id, gate);
          const omIdMeta = a.open_mission?.data?.id;
          let reopen = `mutation {
            ${omIdMeta ? `updateOpenMission(
              id: "${omIdMeta}"
              data: { archived: false, isRishon: false, rishon: null }
            ) {data{id}}` : ''}
            updateAsk(
              id: "${id}"
              data: { archived: true }
            ){data{id}}
          }`;
          await SendToAdmin(reopen, env.ADMINMONTHER).catch((e) => console.error(e));
          // Stamp the lapse on its own so the offer can be restored later
          // (reviveLapsedAsk). Separate and best-effort: a Strapi without
          // Ask.lapsedAt must not stop the reopen above.
          await runAdmin('markAskLapsed', { id: String(id), at: new Date().toISOString() }).catch((e) =>
            console.error('ask finalizer: lapse not stamped', id, e)
          );
          // Their silence was not a yes — tell them so, and the rikma that it is free again (N5).
          await tellMatured(
            askOfferLapsed({
              projectId: a.project?.data?.id,
              name: omMeta?.name ?? '',
              takerId
            }),
            fetch
          );
          await markDone(taid);
          return;
        }
        // Not agreed by both sides (member objection, or a project counter
        // awaiting the candidate's consent, or a candidate counter awaiting a
        // member's yes). Don't materialize; close — a resuming action recreates
        // a fresh timegrama.
        console.log('ask finalizer: not approvable, closing', id, gate);
        await markDone(taid);
        return;
      }

      // Latest negotiated round (ordern:desc → [0]) overrides the OpenMission
      // baseline for the materialized Mesimabetahalich.
      const latest = a.negopendmissions?.data?.[0]?.attributes ?? null;

      let qua = `{ask (id:${id}) {data{ id attributes{
    open_mission{data{id attributes{hearotMeyuchadot
       tafkidims{data{id}} name privatlinks sqadualed dates howMeny publicklinks descrip noofhours perhour baseRate iskvua mission{data{id}}
       acts{data{id}}}}}
        }}}
         }`;
      let res2 = await SendToAdmin(qua, env.ADMINMONTHER).then((res2) => (res2 = res2));
      if (res2.data == null) {
        console.warn(`ask finalizer: ask ${id} open_mission read returned nothing`);
        return markDone(taid);
      }
      const om = res2.data.ask.data.attributes.open_mission.data.attributes;
      const omId = res2.data.ask.data.attributes.open_mission.data.id;

      // Resolve final terms: round value when present, else OpenMission baseline.
      let fName = om.name;
      let fDescrip = om.descrip;
      let fHearot = om.hearotMeyuchadot;
      let fHours = om.noofhours;
      let fPer = om.perhour;
      // How much of it is for the risk, as the same round left it (riskRate.ts).
      const fBase = baseAfterRound(om, latest);
      let fTafkidims = (om.tafkidims?.data || []).map((c) => c.id);
      let fStart = om.sqadualed;
      let fDates = om.dates;
      if (latest) {
        if (latest.name != null) fName = latest.name;
        if (latest.descrip != null) fDescrip = latest.descrip;
        if (latest.hearotMeyuchadot != null) fHearot = latest.hearotMeyuchadot;
        if (latest.noofhours != null) fHours = latest.noofhours;
        if (latest.perhour != null) fPer = latest.perhour;
        if (latest.tafkidims?.data?.length > 0) fTafkidims = latest.tafkidims.data.map((c) => c.id);
        if (latest.date != null) fStart = latest.date;
        if (latest.dates != null) fDates = latest.dates;
      }

      const projectId = res.data.ask.data.attributes.project.data.id;
      const takerUser = res.data.ask.data.attributes.users_permissions_user.data;
      const isMember = memberIds.includes(String(takerUser.id));

      let welcome = ``;
      let adduser = ``;
      if (!isMember) {
        welcome = `createWelcomTop(
            data: {users_permissions_user: "${takerUser.id}",
                  project: "${projectId}"
                  publishedAt: "${d.toISOString()}",
                }
        ) {data{id}}`;
        adduser = `updateProject(
          id: "${projectId}"
         data: {user_1s: [${[...memberIds, takerUser.id]}]}
          ){data{attributes {user_1s{data {id attributes{ email lang}}}}}}`;
      }

      // A mission for several people stays open — and the other candidacies
      // stay valid — until its last seat is taken (PLAN_SHIFTS §2). The two
      // action finalizers learned this in P1; silence approves candidacies too.
      const headcount = await acceptanceEffectAsAdmin((q) => SendToAdmin(q, env.ADMINMONTHER), omId);
      let qub = `mutation
                {
                  createMesimabetahalich(
      data: {project: "${projectId}",
             ${om.mission?.data?.id ? `mission: "${om.mission.data.id}",` : ''}
             hearotMeyuchadot: """${fHearot}""",
             name: """${fName}""",
             descrip: """${fDescrip}""",
             hoursassinged: ${fHours},
             perhour: ${fPer},
             ${fBase != null ? `baseRate: ${fBase},` : ''}
             iskvua:${om.iskvua},
             privatlinks: """${om.privatlinks}""",
             publicklinks: """${om.publicklinks}""",
             users_permissions_user: "${takerUser.id}",
             tafkidims: [${fTafkidims}],
             publishedAt: "${d.toISOString()}",
             open_missions:[${omId}],
             ${fStart != null ? `start: "${fStart}"` : ''}
             ${fDates != null ? `admaticedai: "${fDates}"` : ''}
                  }
  ) {data{id attributes{project{data{attributes{projectName profilePic{data{attributes{url}}}}}}}}}
                  ${welcome}
                  ${adduser}
updateOpenMission(
  id: "${omId}"
  data: {archived: ${headcount.archiveOpenMission}}
) {data{id attributes{ archived asks{data{id}}}}}

 updateAsk(
            id: "${id}"
                                data: { archived: true}
                        ){data{id}}

}
`;
      let res3 = await SendToAdmin(qub, env.ADMINMONTHER).then((res3) => (res3 = res3));
      if (res3.data == null) {
        // Deliberately NOT closed. Unlike the reads above, this is the write
        // that performs the maturation: both sides agreed and the mission is
        // supposed to exist now. Closing the clock here would drop an agreed
        // outcome on the floor, so we let the next run retry.
        // The cost is an unbounded retry with no record of the failure — that
        // is what `attempts`/`lastError` fix (PLAN_TIMEGRAMA phase 5).
        console.error(`ask finalizer: materialization failed for ask ${id}, will retry`, res3);
        return;
      }
      let chiluzh = res3.data.createMesimabetahalich.data.id;

      // The dormancy clock starts with the assignment, as it does when the
      // candidacy is approved by a vote (finalizeAskAcceptance). Without it a
      // mission taken by silence and never touched sat on its taker's name
      // forever (PLAN_CONVERSION_FUNNEL C7.4). Best-effort, like every touch.
      await touchDormancy(execFromAdmin(SendToAdmin, env.ADMINMONTHER), String(chiluzh)).catch(() => null);

      // The customer's deal takes the line at the terms everyone signed (QA C-19).
      if (offerDeal && chiluzh) {
        await fillOfferIntoDeal(runAdmin, offerDeal, {
          takerId: String(takerUser.id),
          amount: Number(fHours) || 0,
          unitPrice: Number(fPer) || 0,
          mesimabetahalichId: String(chiluzh),
        });
      }

      // The shift commitment agreed on this candidacy moves onto the
      // assignment, like hours and rate (PLAN_SHIFTS §3.8).
      if (shiftsEnabled()) {
        try {
          const exec = asService(fetch);
          const commitment = await commitmentForAsk(exec, String(id));
          if (commitment) await setMissionCommitment(exec, String(chiluzh), commitment);
        } catch (e) {
          console.error('ask finalizer: shift commitment not carried', e);
        }
      }

      // Recurring mission → spin up its Monter.
      if (om.iskvua == true) {
        const startDate = fStart != null && new Date(fStart) > d ? fStart : d.toISOString();
        let monti = `mutation{
            createMonter(
              data:{
                mesimabetahalich: "${chiluzh}",
                ani: "mesimabetahalich"
                start: "${startDate}"
                ${fDates != null ? `finish: "${fDates}"` : ''}
              }
            ){data{id}}
            }`;
        await SendToAdmin(monti, env.ADMINMONTHER).catch((e) => console.error(e));

        // The past months the rikma approved, by silence, with the mission.
        await settleOpenMissionBackfill(runAdmin, {
          openMissionId: String(omId),
          missionId: String(chiluzh),
          projectId: String(projectId),
          templateId: om.mission?.data?.id ? String(om.mission.data.id) : null,
          name: String(fName ?? ''),
          userId: String(takerUser.id),
          rate: fPer,
          plannedHours: fHours,
          start: fStart,
        });
      }

      // Onboarding email to a freshly-joined (non-member) candidate.
      if (!isMember) {
        try {
          let ema = res3.data.updateProject.data.attributes.user_1s.data;
          let emailt, la;
          for (let i = 0; i < ema.length; i++) {
            if (ema[i].id == takerUser.id) {
              emailt = ema[i].attributes.email;
              la = ema[i].attributes.lang;
            }
          }
          let langi = la == 'he' || la == 'en' ? la : 'he';
          let data = {
            user: takerUser.attributes.username,
            projectName: res3.data.createMesimabetahalich.data.attributes.project.data.attributes.projectName,
            projectSrc:
              res3.data.createMesimabetahalich.data.attributes.project.data.attributes.profilePic.data.attributes.url,
            missionName: fName,
            email: emailt,
            lang: langi,
            kind: 'exeptedMission',
          };
          const response = await fetch('/api/sma', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          });
          console.log('Success:', response);
        } catch (e) {
          console.error(e);
        }
      }

      // Hand the agreed checklist to the new mission: the winning round's list
      // when it carries one, else the OpenMission baseline. Without this the
      // tasks stay orphaned on the (now archived) offer.
      // The most recent round that recorded a checklist wins; rounds that said
      // nothing about it (e.g. a first proposal) fall through to the baseline.
      const roundWithActs = (a.negopendmissions?.data || []).find(
        (r) => r.attributes?.acts?.data?.length > 0
      );
      const actIds = (roundWithActs?.attributes?.acts?.data ?? om.acts?.data ?? []).map((x) => x.id);
      for (const actId of actIds) {
        let assign = `mutation {
          updateAct(
            id: "${actId}"
            data: { isAssigned: true, myIshur: true, mesimabetahaliches: [${chiluzh}] }
          ){data{id}}
        }`;
        await SendToAdmin(assign, env.ADMINMONTHER).catch((e) => console.error(e));
      }

      // Archive the other (losing) candidates' asks on this mission.
      const otherasks = res3.data.updateOpenMission.data.attributes.asks.data;
      if (headcount.archiveSiblingAsks && otherasks.length > 1) {
        for (let i = 0; i < otherasks.length; i++) {
          if (String(otherasks[i].id) === String(id)) continue;
          let nextquery = `mutation {
                updateAsk(
                       id: "${otherasks[i].id}"
                                data: { archived: true
                            }
                        ){data{id}}
                          }`;
          await SendToAdmin(nextquery, env.ADMINMONTHER).catch((e) => console.error(e));
        }
      }

      // Silence did this — tell the rikma and the one it now belongs to (N5).
      await tellMatured(
        askAccepted({
          projectId,
          name: fName ?? '',
          takerId: takerUser.id,
          takerName: takerUser.attributes?.username
        }),
        fetch
      );

      await markDone(taid);
      return 'sucsses' + id;
    } catch (e) {
      console.error(e);
    }
  }

  async function markDone(taid) {
    let que4 = `mutation {
             updateTimegrama(
     id: ${taid}
             data:{
              done: true
             }){
              data{id}
             }
            }`;
    try {
      await SendToAdmin(que4, env.ADMINMONTHER);
    } catch (e) {
      console.error(e);
    }
  }
</script>
