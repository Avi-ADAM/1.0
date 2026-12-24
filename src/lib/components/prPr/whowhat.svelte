<script>
  import { nameOf } from '$lib/translation/memberName';
  import { t } from '$lib/translations';
  import { get } from 'svelte/store';
  import pic from './../../celim/pic.js';
  import { idPr } from '../../stores/idPr.js';
  import { onMount, tick } from 'svelte';
  import { executeAction } from '$lib/client/actionClient.js';
  import { computeSiteShare } from '$lib/revenue/computeSiteShare.js';
  import { SITE_SHARE_FLAGS, DEFAULT_SITE_SHARE_CONFIG } from '$lib/revenue/config.js';
  import { useFormatMoney } from '$lib/money/context.svelte';
  import { isSiteShareNote } from '$lib/revenue/parseSiteShareNote';
  import { memberShares, partnersIn, rikmaKey } from '$lib/revenue/memberShares';
  import { matchTransfers } from '$lib/revenue/matchTransfers';
  import { shareIncome } from '$lib/revenue/coverSplit';
  import { givesToMember } from '$lib/revenue/splitPreview';
  import { coverLine } from '$lib/revenue/coverView';
  import { freeSale } from '$lib/haluka/autoSplit';
  import CoverBar from '$lib/components/split/CoverBar.svelte';
  import { parseStakeIncomeNote } from '$lib/stake/income';
  import { stakeIncomeLabel } from '$lib/stake/incomeText';
  import { toast } from 'svelte-sonner';
  import Spinner from '$lib/celim/Spinner.svelte';
  import SiteShareDecision from '$lib/components/revenue/SiteShareDecision.svelte';
  /**
   * @typedef {Object} Props
   * @property {any} [fmiData]
   * @property {any} [rikmashes]
   * @property {any} [stipendPayments]
   * @property {boolean} [hagdel]
   * @property {any} [salee]
   * @property {(() => Promise<boolean>) | null} [refresh] Reads the rikma's books again into these props.
   * @property {any} [restime]
   * @property {any} [trili]
   * @property {any} [users]
   * @property {boolean} [already]
   */

  /** @type {Props} */
  let {
    fmiData = [],
    rikmashes = [],
    stipendPayments = [],
    hagdel = false,
    salee = [],
    refresh = null,
    restime,
    trili,
    users,
    already = $bindable(false)
  } = $props();
  /**
   * The sales this split divides — all of them, and no other money. The amount,
   * who holds what, the list on the screen and the sales sent with the proposal
   * all come from here: money that is counted and not sent stays unsplit in the
   * books, and the next split pays it out again.
   */
  const salesNow = () => salee.filter((s) => freeSale(s, trili?.[0]?.id));
  let splitSales = $state.raw(salesNow());
  let revach = $derived(splitSales.reduce((sum, s) => sum + (Number(s.attributes.in) || 0), 0));
  /**
   * What earlier splits covered, by `user:<id>` / `rikma:<id>` (getSplitCover);
   * `null` where this rikma divides by the shares alone.
   * @type {Record<string, number> | null}
   */
  let covered = $state.raw(null);
  /** @type {import('$lib/revenue/coverView').CoverSteps | null} */
  let steps = $state.raw(null);
  /** Hours the rikma has not approved yet: `{ uid, amount }`. @type {{ uid: string, amount: number }[]} */
  let waitingHours = $state.raw([]);
  let coverFailed = $state(false);
  let x = [];
  let meca = [];
  let miDatan = [];
  let noten = [];
  // what about hours alrerady done to mission in progres
  // matbea: Matbea,
  function remove(id) {
    console.log(id);
  }
  function edit(id) {
    console.log(id);
  }
  function confirm(id) {
    console.log(id);
  }
  let ulist = $state([]);
  /**
   * The rikmas that brought a resource here (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md
   * §1.3): each is paid its share like anybody, by a transfer to the rikma.
   * Kept out of `ulist`, which is the members — their votes, their earnings.
   * @type {{ pid: string, name: string, p: number, total: number, x: number, cover: number }[]}
   */
  let partners = $state([]);
  /** Who brought how much (`memberShares`): what `distribute()` divides the money by. */
  let shares = null;
  // The amounts are known: until then a press would propose a split of zeros.
  let ready = $state(false);
  // Display preference: card grid (default) or the legacy spreadsheet table.
  // Both render the same ulist + platform site-share, just different layouts.
  let viewMode = $state('cards'); // 'cards' | 'table'
  let dictidi = {};
  let hal = false;
  let error1 = null;

  /**
   * Amounts a cent apart are the same amount: a proposal opened before splits
   * came out in whole cents was rounded one transfer at a time.
   */
  const differs = (a, b) => Math.abs(a - b) > 0.015;

  function checkSplitChanges() {
    if (
      !currentTosplit ||
      !currentTosplit.attributes.halukas ||
      !currentTosplit.attributes.hervachti
    ) {
      return;
    }

    const existingHalukas = currentTosplit.attributes.halukas.data;
    const existingHervachti = currentTosplit.attributes.hervachti;

    // Check if amounts have changed
    let hasChanges = false;

    // Compare hervachti (split amounts)
    for (let i = 0; i < ulist.length; i++) {
      const currentUser = ulist[i];
      const existingHervachti = currentTosplit.attributes.hervachti.find(
        (h) => h.users_permissions_user.data.id == currentUser.uid
      );

      if (existingHervachti) {
        // Check if the amount has changed
        if (differs(existingHervachti.amount, currentUser.x)) {
          hasChanges = true;
          break;
        }
      } else if (currentUser.x > 0) {
        // New user with amount
        hasChanges = true;
        break;
      }
    }

    // Compare halukas (transfers) - only consider unconfirmed ones as changeable
    if (!hasChanges) {
      const currentTransfers = [];
      for (let i = 0; i < ulist.length; i++) {
        if (ulist[i].le && ulist[i].noten > 0) {
          for (let j = 0; j < ulist[i].le.length; j++) {
            // Platform (site-share) transfers are tracked separately and are NOT
            // part of the tosplit's halukas, so they must be excluded here —
            // otherwise the count never matches and "split changed" fires falsely.
            if (ulist[i].le[j].platform === true) continue;
            currentTransfers.push({
              from: ulist[i].uid,
              to: ulist[i].le[j].leid,
              toProject: ulist[i].le[j].toProject,
              amount: ulist[i].le[j].cama
            });
          }
        }
      }

      // Only consider unconfirmed halukas for comparison
      const unconfirmedHalukas = existingHalukas.filter(
        (h) => !h.attributes.confirmed
      );

      if (currentTransfers.length !== unconfirmedHalukas.length) {
        hasChanges = true;
      } else {
        // Check each transfer against unconfirmed halukas
        for (let transfer of currentTransfers) {
          const existingTransfer = unconfirmedHalukas.find(
            (h) =>
              h.attributes.usersend?.data?.id == transfer.from &&
              // A partner rikma's share is matched by the rikma: whoever holds
              // it for them is not part of the split.
              (transfer.toProject
                ? h.attributes.recive_project?.data?.id == transfer.toProject
                : !h.attributes.recive_project?.data &&
                  h.attributes.userrecive?.data?.id == transfer.to)
          );

          if (
            !existingTransfer ||
            differs(existingTransfer.attributes.amount, transfer.amount)
          ) {
            hasChanges = true;
            break;
          }
        }
      }
    }

    // Build change details
    let changes = [];
    let changesForDisplay = [];

    // Check for new users
    const existingUserIds = existingHervachti.map(
      (h) => h.users_permissions_user.data.id
    );
    for (let user of ulist) {
      if (user.x > 0 && !existingUserIds.includes(user.uid)) {
        const addedText = get(t)('mission.whowhat.addedToSplit');
        changes.push(`${$nameOf(user)} ${addedText}`);
        changesForDisplay.push({
          label: `${$nameOf(user)}:`,
          oldValue: '0',
          newValue: user.x.toFixed(2)
        });
      }
    }

    // Check for amount changes
    for (let i = 0; i < ulist.length; i++) {
      const currentUser = ulist[i];
      const existingUser = existingHervachti.find(
        (h) => h.users_permissions_user.data.id == currentUser.uid
      );

      if (existingUser && differs(existingUser.amount, currentUser.x)) {
        changes.push(
          `${$nameOf(currentUser)}: ${existingUser.amount.toFixed(2)} → ${currentUser.x.toFixed(2)}`
        );
        changesForDisplay.push({
          label: `${$nameOf(currentUser)}:`,
          oldValue: existingUser.amount.toFixed(2),
          newValue: currentUser.x.toFixed(2)
        });
      }
    }

    // The sales that came in since: free to be split, and not in this proposal yet.
    const newSales = newSaleIds();

    if (newSales.length > 0) {
      hasChanges = true;
      const newSalesText = get(t)('mission.whowhat.newSalesAdded');
      changes.push(`${newSales.length} ${newSalesText}`);
      changesForDisplay.push({
        label: get(t)('mission.whowhat.newSalesLabel'),
        oldValue: proposalSaleIds.size.toString(),
        newValue: (proposalSaleIds.size + newSales.length).toString()
      });
    }

    splitChanged = hasChanges;
    showUpdateSuggestion = hasChanges;
    changeDetails = changes.join(', ');
    changesList = changesForDisplay;
  }

  async function updateTosplit() {
    // A discount ("pay less") must carry a reason (PLAN §4) — same rule as ask().
    if (
      SITE_SHARE_FLAGS.manualSplit &&
      platformInfo?.configured &&
      siteShareDirection === 'less' &&
      !siteShareReason.trim()
    ) {
      toast.error(get(t)('mission.whowhat.reasonForDiscount'));
      return;
    }

    let d = new Date();
    updating = true;

    try {
      // The recomputed split, as transfers. Platform (site-share) legs are kept
      // apart: they must NOT enter the tosplit's gating `halukas` set, or the
      // platform member's confirmation would gate the partners (mirrors ask()).
      const transfers = [];
      const platformTransfers = [];
      for (let i = 0; i < ulist.length; i++) {
        if (ulist[i].noten > 0 && ulist[i].le) {
          for (let x = 0; x < ulist[i].le.length; x++) {
            const { leid, toProject, cama, platform } = ulist[i].le[x];
            const leg = {
              from: String(ulist[i].uid),
              ...(toProject ? { toProject } : { to: String(leid) }),
              amount: parseFloat(cama.toFixed(2))
            };
            (platform === true ? platformTransfers : transfers).push(leg);
          }
        }
      }

      // Who earned what.
      let hervachtiArray = [];
      for (let c = 0; c < ulist.length; c++) {
        const amount = ulist[c].x;
        const user = ulist[c].uid;
        if (amount > 0) {
          hervachtiArray.push({
            users_permissions_user: parseInt(user),
            amount: amount,
            mekabel: ulist[c].meca > 0,
            noten: givesToMember(ulist[c])
          });
        }
      }

      const siteShareActive =
        SITE_SHARE_FLAGS.crossRikmaFields && platformInfo?.configured;

      // The reconciliation — update, add, unlink transfers; re-link the sales and
      // mark them pending — runs on the server, membership and the split's state
      // checked there (updateTosplitProposal, PLAN_REALTIME_MIGRATION B9).
      const res = await executeAction('updateTosplitProposal', {
        tosplitId: String(currentTosplit.id),
        projectId: String($idPr),
        transfers,
        hervachti: hervachtiArray,
        newSaleIds: newSaleIds(),
        siteShare: siteShareActive
          ? {
              active: true,
              transfers: platformTransfers,
              reciveProject: String(platformInfo.projectId),
              proposedAmount: siteShareProposed,
              adjustDirection: siteShareDirection,
              adjustReason: siteShareReason || null
            }
          : { active: false }
      }, { showErrorToast: false });
      if (!res?.success) {
        console.error('Error updating tosplit:', res?.error);
        // Refused before a thing was written: the books moved under the screen.
        if (res?.error?.code === 'SPLIT_CHANGED') {
          await reload();
          sayMoved();
        } else {
          toast.error(get(t)('mission.whowhat.updateFailed'));
        }
        return;
      }
      const platformHalukaIds = res.data?.platformHalukaIds ?? [];
      const hadPlatformBefore = res.data?.hadPlatformBefore === true;

      // Income Sale in the MAIN rikma (the platform earned this by providing its
      // service) — mirrors ask() step 2.5. We create it ONLY when site-share is
      // newly introduced in THIS edit (the proposal had none before): the original
      // ask() already recorded one, and we don't track its id, so re-creating on
      // every edit would duplicate the income. If a pre-existing site-share amount
      // changed, the income Sale stays at its original figure (documented gap —
      // closing it needs a stored Sale↔tosplit link; see SITE_SHARE_TRANSFER_SPEC).
      if (
        SITE_SHARE_FLAGS.manualSplit &&
        platformInfo?.configured &&
        siteShareFinal > 0 &&
        !hadPlatformBefore &&
        platformHalukaIds.length > 0
      ) {
        const saleRes = await executeAction('createPlatformSale', {
          projectId: platformInfo.projectId,
          memberId: platformInfo.memberId,
          amount: siteShareFinal,
          publishedAt: d.toISOString(),
          adjustDirection: siteShareDirection,
          adjustReason: siteShareReason || null,
          proposedAmount: siteShareProposed,
          sourceProjectId: String($idPr),
          transferHalukaIds: platformHalukaIds
        });
        if (!saleRes?.success) {
          console.error('[SiteShare] update: failed to create platform sale:', saleRes?.error);
        }
      } else if (
        SITE_SHARE_FLAGS.manualSplit &&
        platformInfo?.configured &&
        hadPlatformBefore
      ) {
        console.warn(
          '[SiteShare] update: existing site-share income Sale not adjusted',
          '(no stored Sale↔tosplit link). Transfer halukas were reconciled.'
        );
      }

      showUpdateSuggestion = false;
      splitChanged = false;
      await reload();
    } catch (e) {
      console.error('Error updating tosplit:', e);
      toast.error(get(t)('mission.whowhat.updateFailed'));
    } finally {
      updating = false;
    }
  }

  // Transfers an earlier press wrote before it had to stop, by what they say.
  // They are linked to no split and nothing ever deletes them, so the next press
  // links these and writes only the rest.
  const drafted = new Map();

  /** The id of the transfer that says `terms`: drafted already, or written now. */
  async function draftOnce(terms, write) {
    const key = JSON.stringify(terms);
    if (!drafted.has(key)) {
      const id = await write();
      if (!id) return null;
      drafted.set(key, id);
    }
    return drafted.get(key);
  }

  /** Nothing was proposed: say why, and leave the button open for another press. */
  function stopBeforeProposal(message) {
    toast.error(message);
    isLoading = false;
    isError = true;
    already = hatzaa;
  }

  /** The books moved while the screen was open: the new numbers are on it now, to be read before another press. */
  function sayMoved() {
    toast.error(get(t)('mission.whowhat.numbersMoved'), { duration: 10000 });
    isLoading = false;
    already = hatzaa;
  }

  async function ask() {
    // A discount ("pay less") must carry a reason (PLAN §4).
    if (
      SITE_SHARE_FLAGS.manualSplit &&
      platformInfo?.configured &&
      siteShareDirection === 'less' &&
      !siteShareReason.trim()
    ) {
      toast.error(get(t)('mission.whowhat.reasonForDiscount'));
      return;
    }

    isLoading = true;
    isSuccess = false;
    isError = false;
    already = true;

    let d = new Date();
    const cookieValueId = document.cookie
      .split('; ')
      .find((row) => row.startsWith('id='))
      ?.split('=')[1];
    
    if (!cookieValueId) {
      console.error('User ID not found in cookies');
      stopBeforeProposal(get(t)('mission.whowhat.userIdNotFound'));
      return;
    }

    // The books as they are now, before a transfer is written: what the member
    // read on the screen is what they are about to propose.
    if (refresh) {
      const read = onScreen();
      if (!(await reload())) {
        stopBeforeProposal(get(t)('mission.whowhat.errorCreatingSplit'));
        return;
      }
      if (onScreen() !== read) {
        sayMoved();
        return;
      }
    }

    // Once the transfers are written, a failure no longer proves that nothing
    // was proposed (a write can land and its answer be lost), and a second split
    // of the same sales could pay everyone twice. From there the button stays
    // closed; a refresh shows what is really there.
    let mayBeProposed = false;

    try {
      // Step 1: Create all halukot using the new action system.
      // Platform (1💗1) transfers are split out: they are the cross-rikma money
      // movement and are tracked separately (both sides confirm + chat), so they
      // must NOT be added to the tosplit's halukas — otherwise the platform
      // member's confirmation would gate the partners' split completion.
      let halukaIds = [];
      let platformHalukaIds = [];

      // A partner rikma's share first: if it cannot be written there is no
      // split to propose, because the money would silently stay with whoever
      // holds it. The row names the rikma and no person; one of its members
      // takes it on after the split is agreed (holdStakeTransfer).
      for (const giver of ulist) {
        for (const leg of giver.le) {
          if (!leg.toProject) continue;
          const terms = {
            projectId: String($idPr),
            partnerId: leg.toProject,
            senderId: String(giver.uid),
            amount: leg.cama
          };
          const id = await draftOnce(terms, async () => {
            const res = await executeAction('createStakeTransfer', terms, { showErrorToast: false });
            if (res?.success && res.data?.halukaId) return res.data.halukaId;
            console.error('[split] createStakeTransfer failed:', res?.error);
            return null;
          });
          if (!id) {
            stopBeforeProposal(get(t)('mission.whowhat.partnerFailed', { name: leg.le }));
            return;
          }
          halukaIds.push(id);
        }
      }

      // The same rule for a member's transfer: a split without it would tell the
      // rikma what that member earned and never pay it.
      for (let i = 0; i < ulist.length; i++) {
        if (ulist[i].noten > 0) {
          for (let x = 0; x < ulist[i].le.length; x++) {
            if (ulist[i].le[x].toProject) continue; // written above
            const isPlatform = ulist[i].le[x].platform === true;
            const halukaData = {
              project: $idPr,
              usersend: String(ulist[i].uid),
              userrecive: String(ulist[i].le[x].leid),
              amount: parseFloat(ulist[i].le[x].cama.toFixed(2)),
              matbea: '2',
              confirmed: false
            };

            // Cross-rikma tagging for the platform transfer — only when the
            // Strapi fields are live (SITE_SHARE_TRANSFER_SPEC.md §1/§7). Gated so
            // a build whose HalukaInput lacks these fields is unaffected. The
            // tosplit link (source_tosplit) is set from the tosplit side below via
            // `siteShareHalukas`, so it isn't needed here. publishedAt’s qid passes
            // `data` straight through HalukaInput, so new keys flow automatically.
            if (isPlatform && SITE_SHARE_FLAGS.crossRikmaFields && platformInfo?.configured) {
              Object.assign(halukaData, {
                isSiteShare: true,
                recive_project: String(platformInfo.projectId),
                proposedAmount: siteShareProposed,
                adjustDirection: siteShareDirection,
                adjustReason: siteShareReason || null,
                autoApproved: true
              });
            }

            const id = await draftOnce(halukaData, async () => {
              const result = await executeAction(
                'createHaluka',
                { data: { ...halukaData, publishedAt: d.toISOString() } },
                { showErrorToast: false }
              );
              const newHalukaId = result?.data?.createHaluka?.data?.id;
              if (result?.success && newHalukaId) return newHalukaId;
              console.error('[split] createHaluka failed:', result?.error);
              return null;
            });
            if (!id) {
              stopBeforeProposal(
                get(t)('mission.whowhat.transferFailed', { from: ulist[i].username, to: ulist[i].le[x].le })
              );
              return;
            }
            (isPlatform ? platformHalukaIds : halukaIds).push(id);
          }
        }
      }

      mayBeProposed = true;

      // Step 2: Build hervachti array
      let hervachtiArray = [];
      for (let c = 0; c < ulist.length; c++) {
        const amount = ulist[c].x;
        const user = ulist[c].uid;
        if (amount > 0) {
          hervachtiArray.push({
            users_permissions_user: parseInt(user),
            amount: amount,
            mekabel: ulist[c].meca > 0,
            noten: givesToMember(ulist[c]),
            nirsham: false // Add missing required field
          });
        }
      }

      // Step 2.5: Site share — TWO records, one per side (dual-project documentation):
      //  (a) income Sale in the MAIN rikma (accounting: the platform earned this by
      //      providing its service), and
      //  (b) the cross-rikma transfer Haluka(s) created above in THIS project
      //      (physical money movement, tracked with both-sides confirm + chat).
      // The Sale references the transfer halukas so an archive can link the two
      // sides. The adjustment (less/more) is auto-approved (PLAN §5); reason kept.
      // See docs/done/PLAN_SITE_SHARE.md §6.1 and src/generated/SITE_SHARE_TRANSFER_SPEC.md.
      console.log('[SiteShare] submit - platformInfo:', JSON.stringify(platformInfo),
                  '| direction:', siteShareDirection, '| final:', siteShareFinal,
                  '| transferHalukas:', JSON.stringify(platformHalukaIds));
      if (SITE_SHARE_FLAGS.manualSplit && platformInfo?.configured && siteShareFinal > 0) {
        const saleRes = await executeAction('createPlatformSale', {
          projectId: platformInfo.projectId,
          memberId: platformInfo.memberId,
          amount: siteShareFinal,
          publishedAt: d.toISOString(),
          // Adjustment is auto-approved (PLAN §5); reason kept for the record.
          adjustDirection: siteShareDirection,
          adjustReason: siteShareReason || null,
          proposedAmount: siteShareProposed,
          sourceProjectId: String($idPr),
          transferHalukaIds: platformHalukaIds
        });
        console.log('[SiteShare] createPlatformSale →', JSON.stringify(saleRes?.data));
        if (!saleRes?.success) {
          console.error('[SiteShare] Failed to create platform sale:', saleRes?.error);
        }
      }

      // Step 3: the sales it divides
      const salesIds = splitSales.map(sale => parseInt(sale.id));

      // Step 4: Create tosplit using the new action system
      // This will automatically send notifications to all project members!
      const tosplitData = {
        publishedAt: d.toISOString(),
        project: $idPr,
        vots: [
          {
            what: true,
            users_permissions_user: cookieValueId
          }
        ],
        halukas: halukaIds,
        hervachti: hervachtiArray,
        ...(salesIds.length > 0 && { sales: salesIds }),
        // Link the platform transfer(s) to this proposal WITHOUT joining the
        // gating `halukas` set (SITE_SHARE_TRANSFER_SPEC.md §7.1). Sets each
        // transfer's `source_tosplit` via the inverse. Gated like the tagging
        // above; `data` passes straight through TosplitInput.
        ...(SITE_SHARE_FLAGS.crossRikmaFields && platformHalukaIds.length > 0
          ? { siteShareHalukas: platformHalukaIds }
          : {})
      };

      // The component words its own failure below; without this the user got the
      // toast twice, once of them the raw internal string ("Parameter
      // validation failed"), which tells them nothing about what to do.
      const tosplitResult = await executeAction(
        'createTosplit',
        { data: tosplitData },
        { showErrorToast: false }
      );

      if (!tosplitResult.success || !tosplitResult.data?.createTosplit?.data?.id) {
        console.error('[split] createTosplit failed:', tosplitResult.error);
        // The server's own check, before it wrote anything: safe to press again.
        if (tosplitResult.error?.code === 'SPLIT_CHANGED') {
          await reload();
          sayMoved();
          return;
        }
        toast.error(get(t)('mission.whowhat.errorCreatingSplit'));
        isLoading = false;
        isError = true;
        return;
      }

      const tosplitId = tosplitResult.data.createTosplit.data.id;
      console.log('Tosplit created successfully:', tosplitId);

      // Gate 3 seeding (PLAN_SITE_SHARE_PER_MEMBER §1/§3): create a `pending`
      // decision for EVERY member with a share, so the "open decisions" reminder
      // has a queryable source of truth. Idempotent server-side; the creator's
      // gate-1 choice below upserts their seeded row to decided/skipped.
      if (platformProjectId) {
        const ssMembers = ulist
          .filter((u) => Number(u.x) > 0 && u.uid)
          .map((u) => ({
            userId: String(u.uid),
            basisAmount: Number(u.x),
            proposedAmount: computeSiteShare({
              payerRole: 'provider',
              baseAmount: Number(u.x),
              matbea: '2',
              config: DEFAULT_SITE_SHARE_CONFIG
            }).siteAmount
          }));
        if (ssMembers.length > 0) {
          const seedRes = await executeAction('seedSiteShareDecisions', {
            tosplitId: String(tosplitId),
            projectId: String($idPr),
            recive_project: String(platformProjectId),
            members: ssMembers
          });
          if (!seedRes?.success) {
            console.error('[SiteShare] seeding failed:', seedRes?.error);
          }
        }
      }

      // Gate 1 (PLAN_SITE_SHARE_PER_MEMBER §2): persist the creator's PERSONAL
      // site-share decision now that the tosplit exists. Identity is taken from
      // the session server-side; we pass only the choice + the basis it was
      // computed from. No transfer Haluka yet — that's the receiving side (M4).
      if (platformProjectId && creatorSSDecision) {
        const basis =
          ulist.find((u) => String(u.uid) === String(cookieValueId))?.x ?? 0;
        const ssRes = await executeAction('decideSiteShare', {
          tosplitId: String(tosplitId),
          projectId: String($idPr),
          recive_project: String(platformProjectId),
          decision: creatorSSDecision.decision,
          amount: creatorSSDecision.amount,
          direction: creatorSSDecision.direction,
          reason: creatorSSDecision.reason,
          proposedAmount: creatorProposed,
          basisAmount: basis
        });
        if (!ssRes?.success) {
          console.error('[SiteShare] creator decision failed:', ssRes?.error);
        }
      }

      // Step 5 (marking the sales pending) and step 6 (the rikma's silence clock)
      // now happen inside createTosplit, on the server (PLAN_REALTIME_MIGRATION B9).

      // Step 5.5 — SOLO RIKMA: the proposal is already unanimous.
      // The creator's `what:true` sits inside the tosplit we just created, and
      // there is nobody else to wait for. Opening a restime timegrama here would
      // park the money for 48h waiting on a vote that can never arrive, so we
      // finalize immediately — the same call halukaask makes when the last
      // member approves. See docs/inprogress/QA_SOLO_RIKMA_2026-08.md B1.
      // The server reads who signs and closes it inside createTosplit:
      // `soloClosed` is true when it did, false when it tried and could not
      // (the call below is the fallback for that alone — approving twice would
      // add the hervachti twice), and absent when somebody else signs too: a
      // second member, or the members of a rikma that holds a share here.
      const soloClosed = tosplitResult.data?.soloClosed === true;
      if (typeof tosplitResult.data?.soloClosed === 'boolean') {
        const soloRes = soloClosed ? { success: true } : await executeAction('approveHaluka', {
          tosplitId: String(tosplitId),
          userId: cookieValueId,
          // The creator's vote is written by approveHaluka itself; passing it
          // again here would record it twice.
          users: [],
          halukot: halukaIds,
          sales: salesIds,
          hervachUpdates: hervachtiArray
            .filter((h) => h.noten !== true && h.mekabel !== true)
            .map((h) => ({
              userId: String(h.users_permissions_user),
              amountDelta: Number(h.amount ?? 0)
            }))
            .filter((u) => u.userId && Number.isFinite(u.amountDelta) && u.amountDelta !== 0),
          projectId: String($idPr)
        });
        if (!soloRes?.success) {
          // The proposal exists and is valid — only the auto-approval failed, so
          // say so instead of pretending the whole thing worked.
          console.error('[solo split] auto-approve failed:', soloRes?.error);
          toast.error(get(t)('mission.whowhat.errorCreatingSplit'));
          isLoading = false;
          isError = true;
          return;
        }
        console.log('✅ Solo tosplit created and approved in one step');
        toast.success(get(t)('mission.whowhat.splitApproved'));
        isLoading = false;
        isSuccess = true;
        hatzaa = true;
        already = true;
        noofok = 1;
        noofno = 0;
        noofw = 0;
        return;
      }

      console.log('✅ Tosplit created successfully with automatic notifications!');
      toast.success(get(t)('mission.whowhat.splitCreated'));
      isLoading = false;
      isSuccess = true;

      // Immediately reflect the new state: switch to the "proposal pending" view so
      // the create button + site-share box disappear and the creator's vote shows.
      // Without this the form stays put and a second click would duplicate the split.
      hatzaa = true;
      already = true;
      noofok = 1; // the creator's own "what:true" vote
      noofno = 0;
      noofw = Math.max(0, ulist.length - 1);

    } catch (e) {
      error1 = e;
      console.error('Error creating tosplit:', error1);
      toast.error(get(t)('mission.whowhat.errorCreatingSplit'));
      isLoading = false;
      isError = true;
      already = mayBeProposed;
    }
  }

  let hatzaa = $state(false);
  let noofok = $state(),
    noofw = $state(),
    noofno = $state(0);
  let splitChanged = $state(false);
  let currentTosplit = $state(null);
  let showUpdateSuggestion = $state(false);
  let changeDetails = $state('');
  let changesList = $state([]);
  let updating = $state(false);
  
  // Button states
  let isLoading = $state(false);
  let isSuccess = $state(false);
  let isError = $state(false);

  // Site share — display-time preview of the platform's service line.
  // siteShareProposed is what the system suggests; the payer may keep it, pay
  // less (reason required) or more (reason optional). Both directions are
  // auto-approved (PLAN §4/§5). platformInfo is reused by ask() so we don't
  // resolve the platform project twice.
  let siteShareProposed = $state(0);
  let platformInfo = $state(null); // { projectId, memberId, configured }
  let siteShareDirection = $state('as_is'); // 'as_is' | 'less' | 'more'
  let siteShareCustom = $state(0); // the payer's chosen amount when adjusting
  let siteShareReason = $state('');
  // The giver→platform transfers the matching produced (for display under the table).
  let platformTransfers = $state([]);

  // The final amount that will actually be recorded.
  let siteShareFinal = $derived(
    siteShareDirection === 'as_is'
      ? siteShareProposed
      : Number(siteShareCustom) > 0
        ? Number(siteShareCustom)
        : siteShareProposed
  );

  // ── M1 decouple (per-member migration) ───────────────────────────────────────
  // The COLLECTIVE site-share — the platform as a synthetic receiver INSIDE
  // distribute(), funded mechanically by deducting `netBase = revach − siteShare`
  // and matching givers to it — is decoupled. With this OFF, distribute() is a
  // pure 100% peer split on the FULL revach, and every collective branch below
  // (platformActive, the ask()/update reconcile, createPlatformSale, the UI box)
  // goes inert because `platformInfo` is never configured (see resolveSiteShare).
  // The per-member personal layer (M2, PLAN_SITE_SHARE_PER_MEMBER §0/§2) replaces
  // it and lives OUTSIDE distribute(). Flip to true to restore the old model.
  const COLLECTIVE_SITE_SHARE = false;

  // True when the platform takes a real share of THIS split. Kept as a function
  // (not $derived) so distribute() can call it imperatively while recomputing.
  // NOTE: this is NOT gated on view-mode (trili). When viewing an existing
  // proposal we reconstruct the stored site-share (see onMount) so the recompute
  // reproduces it — otherwise the partners' amounts and the missing platform card
  // would register as a false "split changed".
  function platformActive() {
    return (
      COLLECTIVE_SITE_SHARE &&
      SITE_SHARE_FLAGS.manualSplit &&
      Boolean(platformInfo?.configured) &&
      siteShareFinal > 0
    );
  }

  // Reactive twin of platformActive() for the template (card visibility). Shown in
  // both create AND view modes so the proposal always displays the site share.
  let showPlatformCol = $derived(
    COLLECTIVE_SITE_SHARE &&
      SITE_SHARE_FLAGS.manualSplit &&
      Boolean(platformInfo?.configured) &&
      siteShareFinal > 0
  );

  // ── M2: per-member personal site-share (gate 1 — creator decides their OWN) ──
  // Independent of COLLECTIVE_SITE_SHARE: the personal layer always resolves the
  // platform project (for recive_project) and offers THIS creator a contribution
  // out of their own share. The choice is captured here and persisted right after
  // the tosplit is created in ask() (decideSiteShare needs the new tosplit id).
  let myId = $state(null); // current user (creator), from the id cookie
  let platformProjectId = $state(null); // the platform rikma (recive_project)
  let creatorSSDecision = $state(null); // { decision, amount, direction, reason }

  // The creator's own fair share — the basis computeSiteShare runs on.
  let creatorShare = $derived(
    myId != null ? (ulist.find((u) => String(u.uid) === String(myId))?.x ?? 0) : 0
  );
  let creatorProposed = $derived(
    creatorShare > 0
      ? computeSiteShare({
          payerRole: 'provider',
          baseAmount: creatorShare,
          matbea: '2',
          config: DEFAULT_SITE_SHARE_CONFIG
        }).siteAmount
      : 0
  );
  // Prompt the creator only while creating a NEW split, when a platform exists and
  // they actually earned a share to give from.
  let showCreatorSiteShare = $derived(
    !hatzaa && !already && platformProjectId != null && creatorShare > 0
  );

  function readIdCookie() {
    if (typeof document === 'undefined') return null;
    return (
      document.cookie
        .split('; ')
        .find((row) => row.startsWith('id='))
        ?.split('=')[1] ?? null
    );
  }

  // Resolve the platform project for the PERSONAL layer (recive_project only — the
  // receiver/volunteer is chosen later, M4). NOT gated on COLLECTIVE_SITE_SHARE.
  async function resolvePersonalSiteShare() {
    const pp = await executeAction('getPlatformProject', {});
    if (!pp.success || !pp.data?.configured) return;
    const pid = pp.data.projectId;
    if (!pid || String($idPr) === String(pid)) return; // the platform's own split
    platformProjectId = String(pid);
  }

  function onCreatorDecide(payload) {
    creatorSSDecision = payload; // captured; persisted after tosplit creation (ask)
  }

  function pickDirection(dir) {
    siteShareDirection = dir;
    if (dir !== 'as_is' && !(Number(siteShareCustom) > 0)) {
      siteShareCustom = siteShareProposed; // seed the input from the suggestion
    }
    if (dir === 'as_is') siteShareReason = '';
    distribute(); // the platform's share changed → re-split the remainder
  }

  // Re-split when the payer edits the custom amount (less/more).
  function onSiteShareAmount() {
    distribute();
  }

  async function resolveSiteShare() {
    // M1: collective site-share decoupled — leave platformInfo unconfigured so
    // distribute() runs as a pure 100% peer split (PLAN_SITE_SHARE_PER_MEMBER §0).
    if (!COLLECTIVE_SITE_SHARE) return;
    if (!SITE_SHARE_FLAGS.manualSplit) return;
    const pp = await executeAction('getPlatformProject', {});
    console.log('[SiteShare] getPlatformProject →', JSON.stringify(pp?.data));
    if (!pp.success || !pp.data?.configured) return;

    const projectId = pp.data.projectId;
    const memberId = pp.data.treasuryUserId; // first platform member
    const isPlatformOwnSplit = projectId && String($idPr) === String(projectId);
    if (isPlatformOwnSplit || !memberId) return;

    platformInfo = { projectId, memberId, configured: true };

    const { siteAmount } = computeSiteShare({
      payerRole: 'provider',
      baseAmount: revach,
      matbea: '2',
      config: DEFAULT_SITE_SHARE_CONFIG
    });
    siteShareProposed = siteAmount;
    console.log('[SiteShare] preview siteAmount:', siteAmount);
  }

  onMount(async () => {
    myId = readIdCookie();

    // Resolve the platform's service line BEFORE distributing, so partners split
    // the NET base (revach − site share) and the deducted amount is routed to the
    // platform as a real transfer. Shows in the proposal table, not only on submit.
    await resolveSiteShare();

    // M2 per-member layer: the platform project, so the personal contribution
    // prompt (gate 1) can render. Independent of the collective switch above.
    await Promise.all([resolvePersonalSiteShare(), load()]);
  });

  /** Read the rikma's books again, and compute the screen from them. False when they could not be read. */
  async function reload() {
    if (refresh) {
      if (!(await refresh())) return false;
      await tick(); // the new books are in the props
    }
    return load();
  }

  /** What the member reads and is about to propose, to tell whether it moved. */
  const onScreen = () =>
    JSON.stringify([
      currentTosplit?.id ?? null,
      splitSales.map((s) => String(s.id)).sort(),
      [...ulist.map((u) => [String(u.uid), u.x, u.noten]), ...partners.map((r) => [r.pid, r.x])].map(([who, ...n]) => [
        who,
        ...n.map((v) => v.toFixed(2))
      ])
    ]);

  /**
   * Compute the whole screen from the books in the props. False when what
   * earlier splits covered could not be read: the server would refuse any
   * numbers computed without it, so none are shown.
   */
  async function load() {
    const res = await executeAction(
      'getSplitCover',
      { projectId: String($idPr), ...(trili[0] ? { tosplitId: String(trili[0].id) } : {}) },
      { showErrorToast: false }
    );
    coverFailed = !res?.success;
    if (coverFailed) return false;

    // From here to the end in one step, so the screen never mixes two readings.
    covered = res.data?.covered ?? null;
    waitingHours = res.data?.waiting ?? [];
    currentTosplit = trili[0] ?? null;
    hatzaa = currentTosplit != null;
    if (hatzaa) already = true;
    splitSales = salesNow();
    cal();
    buildBase();

    // View mode: an existing proposal already has the site-share baked into its
    // stored hervachti (the partners split the NET base). Reconstruct that exact
    // amount so distribute() reproduces the same split + platform transfers —
    // otherwise the recompute (which would re-derive a fresh suggestion) drifts
    // from what was stored and the UI falsely flags "split changed".
    if (currentTosplit && platformInfo?.configured) {
      const stored = currentTosplit.attributes.hervachti || [];
      const sumStored = stored.reduce((s, h) => s + (h.amount || 0), 0);
      const inferred = revach - sumStored; // = the site-share that was deducted
      // Pin the proposal to the stored amount: covers as-is AND adjusted
      // (less/more) splits, and 0 for old splits that predate site-share.
      siteShareProposed = inferred > 0.01 ? inferred : 0;
      siteShareDirection = 'as_is';
    }

    // Now split the remainder among partners + route the site share to the platform.
    distribute();
    ready = true;
    return true;
  }

  /** How much of the split's money each member holds. */
  function cal() {
    dictidi = {};
    for (const s of splitSales) {
      const holder = s.attributes.users_permissions_user?.data?.id;
      if (holder != null) dictidi[holder] = (dictidi[holder] ?? 0) + (Number(s.attributes.in) || 0);
    }
  }
  // buildBase: compute each user's totals + percentage-of-rikma. The actual
  // per-user split amounts and transfers are computed in distribute(), which can
  // re-run whenever the platform's share changes (so partners split the remainder).
  function buildBase() {
    // Who brought how much of the rikma's value: missions, resources, confirmed
    // stipends. A resource of a partner rikma counts for that rikma.
    shares = memberShares({
      users,
      fmiData,
      rikmashes,
      stipendPayments,
      partners: partnersIn(rikmashes)
    });
    const { rows, partnerRows } = shares;

    partners = partnerRows
      .filter((r) => r.total > 0)
      .map((r) => ({ pid: String(r.pid), name: r.projectName, p: r.p, total: r.total, x: 0, cover: 0 }));

    // Build ulist for ALL users
    ulist = [];
    let counter = 0;
    let pmcounter = 0;

    for (let i = 0; i < users.length; i++) {
      counter += 1;

      const { total, p } = rows[i];
      ulist.push({
        ihave: dictidi[users[i].id] || 0,
        total,
        uid: users[i].id,
        username: $nameOf(users[i].attributes),
        src: users[i].attributes.profilePic?.data?.attributes?.url ?? pic,
        p,
        un: $nameOf(users[i]),
        s: p,
        s2: 100,
        d: pmcounter,
        o: 'visible',
        c: `url(#img${counter})`,
        imid: `img${counter}`,
        x: 0,
        cover: 0, // how much of `x` covers what they brought; the rest is surplus
        meca: 0,
        noten: 0,
        cama: 0,
        le: [],
        kibal: false,
        latet: 0
      });

      pmcounter -= p;
    }
  }

  // distribute: split the (possibly net) base among partners and match givers to
  // receivers — `matchTransfers`, the same matching the preview and the
  // scheduled run use. A partner rikma is a receiver of its whole share (it
  // holds none of this rikma's sales). The platform (1💗1) is added as an extra
  // RECEIVER too — kept out of `ulist` so the voting/hervachti machinery for
  // project members is untouched.
  // Re-runnable: called on mount and whenever the payer adjusts the site share.
  function distribute() {
    const active = platformActive();
    // Partners split what's left AFTER the platform takes its share.
    const netBase = Math.max(0, revach - (active ? siteShareFinal : 0));

    // What each one gets of the net base → surplus (noten) / deficit (meca).
    const share = shareIncome(netBase, shares, covered ?? undefined);
    steps = covered ? { need: share.need, cover: share.cover, surplus: share.surplus } : null;
    for (let i = 0; i < ulist.length; i++) {
      const mine = share.ofMember(ulist[i].uid);
      ulist[i].x = mine.amount;
      ulist[i].cover = mine.cover;
      const surplus = ulist[i].ihave - ulist[i].x;
      if (surplus < -0.000001) {
        ulist[i].meca = -surplus;
        ulist[i].noten = 0;
      } else if (surplus > 0.000001) {
        ulist[i].noten = surplus;
        ulist[i].meca = 0;
      } else {
        ulist[i].meca = 0;
        ulist[i].noten = 0;
      }
      ulist[i].cama = 0;
      ulist[i].le = [];
      ulist[i].kibal = false;
      ulist[i].latet = ulist[i].noten;
    }
    for (const r of partners) {
      const theirs = share.ofPartner(r.pid);
      r.x = theirs.amount;
      r.cover = theirs.cover;
    }

    // `meca` stays each member's full deficit for display: the matching works on
    // its own copies, and ulist order never changes between recomputes.
    const legs = matchTransfers(
      ulist.map((u, idx) => ({ of: idx, id: u.uid, give: u.noten })),
      [
        ...ulist.map((u) => ({ of: { le: u.username, leid: u.uid }, id: u.uid, need: u.meca })),
        ...partners.map((r) => ({
          of: { le: r.name, leid: rikmaKey(r.pid), toProject: r.pid },
          id: r.pid,
          need: r.x,
          outside: true
        })),
        ...(active
          ? [{ of: { le: '1💗1', leid: platformInfo?.memberId, platform: true }, id: 'platform', need: siteShareFinal, outside: true }]
          : [])
      ]
    );
    platformTransfers = [];
    for (const { from, to, amount } of legs) {
      ulist[from].le.push({ ...to, cama: amount });
      if ('platform' in to) {
        platformTransfers.push({ fromId: ulist[from].uid, fromName: ulist[from].username, amount });
      }
    }

    // Debug log to see the results
    console.log(
      'Transfer calculation results:',
      ulist.map((u) => ({
        name: $nameOf(u),
        shouldGet: u.x.toFixed(2),
        has: u.ihave.toFixed(2),
        needsToGive: u.noten.toFixed(2),
        needsToReceive: u.meca.toFixed(2),
        transfers: u.le
      })),
      '| platform share:',
      active ? siteShareFinal.toFixed(2) : 0
    );

    ulist = ulist;

    // Check for split changes after calculation is complete
    if (currentTosplit) {
      checkSplitChanges();
    }
  }
  // ── Display only (canvas "MobileSplit" / "DesktopSplit"). Nothing below is
  // read by ask() / updateTosplit(); it only draws the ulist they act on. ──
  const fmtMoney = useFormatMoney();
  const initialOf = (name) => (String(name || '?').trim().charAt(0) || '?').toUpperCase();
  let myRow = $derived(myId != null ? (ulist.find((u) => String(u.uid) === String(myId)) ?? null) : null);
  let barMax = $derived(ulist.reduce((m, u) => Math.max(m, u.x || 0, u.ihave || 0), 0));
  const barPct = (v) => (barMax > 0 ? Math.max(0, Math.min(100, ((v || 0) / barMax) * 100)) : 0);
  let votes = $derived.by(() => {
    const vots = currentTosplit?.attributes?.vots;
    if (!vots) return { yes: Number(noofok) || 0, no: Number(noofno) || 0, waiting: Number(noofw) || 0 };
    const yes = vots.filter((v) => v.what == true).length;
    return { yes, no: vots.length - yes, waiting: Math.max(0, ulist.length - vots.length) };
  });
  /** @returns {'yes' | 'no' | 'waiting'} */
  function voteOf(uid) {
    const vots = currentTosplit?.attributes?.vots;
    if (!vots) return String(uid) === String(myId) ? 'yes' : 'waiting';
    const v = vots.find((x) => String(x?.users_permissions_user?.data?.id) === String(uid));
    return !v ? 'waiting' : v.what == true ? 'yes' : 'no';
  }
  let votesLine = $derived(
    [
      $t('shop.sp.ww.votesYes', { count: votes.yes }),
      votes.no > 0 ? $t('shop.sp.ww.votesNo', { count: votes.no }) : '',
      votes.waiting > 0 ? $t('shop.sp.ww.votesWaiting', { count: votes.waiting }) : ''
    ]
      .filter(Boolean)
      .join(' · ')
  );
  // The sales a proposal covers: the open one's own, or — before one exists —
  // the ones ask() would link.
  let proposalSaleIds = $derived(new Set((currentTosplit?.attributes?.sales?.data ?? []).map((s) => String(s.id))));
  let includedSales = $derived(
    currentTosplit ? salee.filter((s) => proposalSaleIds.has(String(s.id))) : splitSales
  );
  /** Sales the open proposal does not have yet. */
  const newSaleIds = () => splitSales.map((s) => String(s.id)).filter((id) => !proposalSaleIds.has(id));
  /** Whose hours wait for approval, and what they are worth. */
  let waitingLine = $derived(
    waitingHours
      .map((w) => `${$nameOf(ulist.find((u) => String(u.uid) === w.uid)) || '—'} · ${fmtMoney(w.amount)}`)
      .join(', ')
  );
  /** How much of a share covers what they brought, and how much is surplus. */
  const partsOf = (x, cover) =>
    x - cover < 0.005
      ? $t('shop.sp.cover.allCover')
      : cover < 0.005
        ? $t('shop.sp.cover.allSurplus')
        : $t('shop.sp.cover.parts', { cover: fmtMoney(cover), surplus: fmtMoney(x - cover) });
  /** One line of the calculation: `who` is a key of `covered`. */
  const lineOf = (who, total) => coverLine(total, covered?.[who]);
  /** The members whose transfers make up a partner rikma's share. */
  const fundersOf = (pid) =>
    ulist.flatMap((u) => u.le.filter((l) => l.toProject === pid).map((l) => `${$nameOf(u)} · ${fmtMoney(l.cama)}`));
  let openClaims = $derived(
    salee.filter((s) => s.attributes.holderStatus === 'open' && !s.attributes.splited).length
  );
  function saleName(s) {
    const linked = s?.attributes?.matanot?.data?.attributes?.name;
    if (linked) return linked;
    if (isSiteShareNote(s?.attributes?.note)) return $t('project.hamatanot.siteShare.label');
    const stake = parseStakeIncomeNote(s?.attributes?.note);
    if (stake) return stakeIncomeLabel(stake, $t);
    return $t('project.hamatanot.unknownProduct');
  }
</script>

<!-- Under a share: what it is made of, and the arithmetic for whoever wants to check it. -->
{#snippet made(who, row)}
  {#if covered}
    {@const line = lineOf(who, row.total)}
    {#if row.x > 0}<span class="ww-muted ww-parts">{partsOf(row.x, row.cover)}</span>{/if}
    <details class="ww-how">
      <summary>{$t('shop.sp.cover.how')}</summary>
      <dl class="ww-rows">
        <dt>{$t('shop.sp.cover.brought')}</dt>
        <dd><bdi>{fmtMoney(line.value)}</bdi></dd>
        <dt>{$t('shop.sp.cover.before')}</dt>
        <dd><bdi>{fmtMoney(line.before)}</bdi></dd>
        <dt>{$t('shop.sp.cover.missing')}</dt>
        <dd><bdi>{fmtMoney(line.missing)}</bdi></dd>
        <dt>{$t('shop.sp.cover.now')}</dt>
        <dd><bdi>{fmtMoney(row.cover)}</bdi></dd>
      </dl>
    </details>
  {/if}
{/snippet}

<div class="ww">
  <div class="ww-main">
    {#if showUpdateSuggestion}
      <section class="ww-change" aria-labelledby="ww-change-title">
        <strong id="ww-change-title">{$t('mission.whowhat.splitChanged')}</strong>
        <p>{$t('mission.whowhat.splitChangedMsg')}</p>
        {#if changesList.length > 0}
          <ul class="ww-changes" aria-label={$t('mission.whowhat.changesDetected')}>
            {#each changesList as change}
              <li>
                <span>{change.label}</span>
                <bdi>{change.oldValue}</bdi>
                <svg class="ww-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                <bdi class="ww-new">{change.newValue}</bdi>
              </li>
            {/each}
          </ul>
        {/if}
        <div class="ww-row">
          <button type="button" class="sh-btn sh-btn-warn" onclick={updateTosplit} disabled={updating} aria-busy={updating}>{$t('mission.whowhat.updateSplit')}</button>
          <button type="button" class="sh-btn sh-btn-quiet" onclick={() => (showUpdateSuggestion = false)}>{$t('shop.sp.ww.keepAsIs')}</button>
        </div>
      </section>
    {/if}

    {#if coverFailed}
      <section class="ww-change" role="alert">
        <p>{$t('shop.sp.cover.unread')}</p>
        <div class="ww-row">
          <button type="button" class="sh-btn sh-btn-warn" onclick={reload}>{$t('project.hamatanot.tryAgain')}</button>
        </div>
      </section>
    {:else if !ready}
      <div class="ww-wait"><Spinner /></div>
    {/if}

    {#if ready && steps}
      <section class="sh-card-2 ww-steps" aria-label={$t('shop.sp.cover.title')}>
        <CoverBar {steps} format={fmtMoney} />
      </section>
    {/if}
    {#if ready && waitingHours.length > 0}
      <section class="sh-card-2 ww-steps ww-hours">
        <p>{$t('shop.sp.cover.hoursWait', { who: waitingLine })}</p>
        <div class="ww-row">
          <a class="sh-btn sh-btn-quiet" href="/moach/{$idPr}/votes">{$t('shop.sp.cover.hoursLink')}</a>
        </div>
      </section>
    {/if}

    {#if ready}
    <section class="ww-calc" aria-labelledby="ww-calc-title">
      <div class="ww-calc-head">
        <h2 id="ww-calc-title" class="sh-section-label">{$t('mission.whowhat.calculationTable')}</h2>
        <div class="sh-seg ww-seg" role="group" aria-label={$t('mission.whowhat.calculationTable')}>
          <button type="button" aria-pressed={viewMode === 'cards'} onclick={() => (viewMode = 'cards')}>{$t('mission.whowhat.cards')}</button>
          <button type="button" aria-pressed={viewMode === 'table'} onclick={() => (viewMode = 'table')}>{$t('mission.whowhat.table')}</button>
        </div>
      </div>

      {#if viewMode === 'cards'}
        <div class="ww-cards">
          {#each ulist as data (data.uid)}
            <article class="sh-card-2 ww-card" class:ww-card-give={revach > 0 && data.noten > 0.01}>
              <div class="ww-card-head">
                <span class="ww-av" aria-hidden="true">{initialOf($nameOf(data))}</span>
                <div class="ww-id">
                  <strong>{$nameOf(data)}</strong>
                  <span class="ww-muted">{data.p.toFixed(1)}% {$t('mission.whowhat.percentageInRikma')}</span>
                </div>
                {#if revach > 0 && data.noten > 0.01}
                  <span class="sh-chip sh-chip-accent">{$t('shop.sp.give', { amount: fmtMoney(data.noten) })}</span>
                {:else if revach > 0 && data.meca > 0.01}
                  <span class="sh-chip sh-chip-ok">{$t('shop.sp.receive', { amount: fmtMoney(data.meca) })}</span>
                {:else}
                  <span class="sh-chip sh-chip-muted">{$t('mission.whowhat.balanced')}</span>
                {/if}
              </div>
              <div class="ww-bars" aria-hidden="true">
                <span class="ww-bar"><span class="ww-bar-share" style:width="{barPct(revach > 0 ? data.x : 0)}%"></span></span>
                <span class="ww-bar"><span class="ww-bar-hold" style:width="{barPct(data.ihave)}%"></span></span>
              </div>
              <dl class="ww-rows">
                <dt>{$t('mission.whowhat.profitShare')}</dt>
                <dd class="ww-share"><bdi>{fmtMoney(revach > 0 ? data.x : 0)}</bdi></dd>
                <dt>{$t('shop.sp.ww.held', { name: $nameOf(data) })}</dt>
                <dd class="ww-hold"><bdi>{fmtMoney(data.ihave || 0)}</bdi></dd>
              </dl>
              {@render made(`user:${data.uid}`, data)}
              {#if data.le && data.le.length > 0}
                <div class="ww-transfers">
                  <span class="ww-muted">{$t('mission.whowhat.giveTo')}</span>
                  {#each data.le as ee}
                    <div class="ww-transfer" class:ww-plat={ee.platform}>
                      <svg class="ww-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                      <span class="ww-grow">{ee.le}</span>
                      <bdi class="ww-strong">{fmtMoney(ee.cama)}</bdi>
                    </div>
                  {/each}
                </div>
              {/if}
            </article>
          {/each}

          {#each partners as r (r.pid)}
            <article class="sh-card-2 ww-card ww-partner">
              <div class="ww-card-head">
                <span class="ww-av" aria-hidden="true">{initialOf(r.name)}</span>
                <div class="ww-id">
                  <strong dir="auto">{r.name}</strong>
                  <span class="ww-muted">{r.p.toFixed(1)}% · {$t('mission.whowhat.partnerRikma')}</span>
                </div>
                {#if revach > 0 && r.x > 0.01}
                  <span class="sh-chip sh-chip-ok">{$t('shop.sp.receive', { amount: fmtMoney(r.x) })}</span>
                {/if}
              </div>
              {@render made(rikmaKey(r.pid), r)}
              {#if fundersOf(r.pid).length > 0}
                <span class="ww-muted">{$t('mission.whowhat.fundedBy')} {fundersOf(r.pid).join(', ')}</span>
                <p class="ww-note">{$t('mission.whowhat.partnerWaits')}</p>
              {/if}
            </article>
          {/each}

          {#if showPlatformCol}
            <article class="sh-card-2 ww-card ww-platform">
              <div class="ww-card-head">
                <span class="ww-av ww-av-plat" aria-hidden="true">1·1</span>
                <div class="ww-id">
                  <strong>1💗1</strong>
                  <span class="ww-muted">
                    {revach > 0 ? ((siteShareFinal / revach) * 100).toFixed(1) : '0'}% · {$t('mission.whowhat.mgmtPartnership')}
                  </span>
                </div>
                <bdi class="ww-strong ww-gold">{fmtMoney(siteShareFinal)}</bdi>
              </div>
              {#if platformTransfers.length > 0}
                <span class="ww-muted">
                  {$t('mission.whowhat.fundedBy')}
                  {platformTransfers.map((tr) => `${tr.fromName} · ${fmtMoney(tr.amount)}`).join(', ')}
                </span>
              {/if}
            </article>
          {/if}
        </div>
      {:else}
        <div class="sh-table-wrap">
          <table class="sh-table ww-table">
            <thead>
              <tr>
                <th scope="col"><span class="ww-sr">{$t('mission.whowhat.name')}</span></th>
                {#each ulist as data (data.uid)}
                  <th scope="col">
                    <span class="ww-th"><span class="ww-av ww-av-sm" aria-hidden="true">{initialOf($nameOf(data))}</span>{$nameOf(data)}</span>
                  </th>
                {/each}
                {#each partners as r (r.pid)}<th scope="col"><span dir="auto">{r.name}</span></th>{/each}
                {#if showPlatformCol}<th scope="col" class="ww-gold">1💗1</th>{/if}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">{$t('mission.whowhat.profitShare')}</th>
                {#each ulist as data (data.uid)}<td class="sh-num ww-share"><bdi>{fmtMoney(revach > 0 ? data.x : 0)}</bdi></td>{/each}
                {#each partners as r (r.pid)}<td class="sh-num ww-share"><bdi>{fmtMoney(r.x)}</bdi></td>{/each}
                {#if showPlatformCol}<td class="sh-num ww-plat-cell"><bdi>{fmtMoney(siteShareFinal)}</bdi></td>{/if}
              </tr>
              {#if covered}
                {@const people = [
                  ...ulist.map((u) => ({ who: `user:${u.uid}`, x: u.x, cover: u.cover, ...lineOf(`user:${u.uid}`, u.total) })),
                  ...partners.map((r) => ({ who: rikmaKey(r.pid), x: r.x, cover: r.cover, ...lineOf(rikmaKey(r.pid), r.total) }))
                ]}
                {#each [
                  { name: $t('shop.sp.cover.ofItCover'), of: (/** @type {typeof people[0]} */ w) => w.cover },
                  { name: $t('shop.sp.cover.ofItSurplus'), of: (/** @type {typeof people[0]} */ w) => w.x - w.cover },
                  { name: $t('shop.sp.cover.brought'), of: (/** @type {typeof people[0]} */ w) => w.value },
                  { name: $t('shop.sp.cover.before'), of: (/** @type {typeof people[0]} */ w) => w.before },
                  { name: $t('shop.sp.cover.missing'), of: (/** @type {typeof people[0]} */ w) => w.missing }
                ] as row (row.name)}
                  <tr>
                    <th scope="row">{row.name}</th>
                    {#each people as w (w.who)}<td class="sh-num"><bdi>{fmtMoney(row.of(w))}</bdi></td>{/each}
                    {#if showPlatformCol}<td class="ww-plat-cell">—</td>{/if}
                  </tr>
                {/each}
              {/if}
              <tr>
                <th scope="row">{$t('mission.whowhat.myAmount')}</th>
                {#each ulist as data (data.uid)}<td class="sh-num"><bdi>{fmtMoney(data.ihave || 0)}</bdi></td>{/each}
                {#each partners as r (r.pid)}<td>—</td>{/each}
                {#if showPlatformCol}<td class="ww-plat-cell">—</td>{/if}
              </tr>
              <tr>
                <th scope="row">{$t('mission.whowhat.amountToGive')}</th>
                {#each ulist as data (data.uid)}
                  <td class="sh-num" class:ww-give={revach > 0 && data.noten > 0.01}>
                    {#if revach > 0 && data.noten > 0.01}<bdi>{fmtMoney(data.noten)}</bdi>{:else}—{/if}
                  </td>
                {/each}
                {#each partners as r (r.pid)}<td>—</td>{/each}
                {#if showPlatformCol}<td class="ww-plat-cell">—</td>{/if}
              </tr>
              <tr>
                <th scope="row">{$t('mission.whowhat.giveTo')}</th>
                {#each ulist as data (data.uid)}
                  <td class="ww-to">
                    {#if data.le && data.le.length > 0}
                      {#each data.le as ee}<span class="ww-to-line">{ee.le} <bdi>{fmtMoney(ee.cama)}</bdi></span>{/each}
                    {:else}—{/if}
                  </td>
                {/each}
                {#each partners as r (r.pid)}<td>—</td>{/each}
                {#if showPlatformCol}<td class="ww-plat-cell">—</td>{/if}
              </tr>
              <tr>
                <th scope="row">{$t('mission.whowhat.amountToReceive')}</th>
                {#each ulist as data (data.uid)}
                  <td class="sh-num" class:ww-get={revach > 0 && data.meca > 0.01}>
                    {#if revach > 0 && data.meca > 0.01}<bdi>{fmtMoney(data.meca)}</bdi>{:else}—{/if}
                  </td>
                {/each}
                {#each partners as r (r.pid)}
                  <td class="sh-num" class:ww-get={r.x > 0.01}>{#if r.x > 0.01}<bdi>{fmtMoney(r.x)}</bdi>{:else}—{/if}</td>
                {/each}
                {#if showPlatformCol}<td class="sh-num ww-plat-cell"><bdi>{fmtMoney(siteShareFinal)}</bdi></td>{/if}
              </tr>
              <tr>
                <th scope="row">{$t('mission.whowhat.percentageInRikma')}</th>
                {#each ulist as data (data.uid)}<td class="sh-num">{data.p.toFixed(2)}</td>{/each}
                {#each partners as r (r.pid)}<td class="sh-num">{r.p.toFixed(2)}</td>{/each}
                {#if showPlatformCol}<td class="sh-num ww-plat-cell">{revach > 0 ? ((siteShareFinal / revach) * 100).toFixed(2) : '0'}</td>{/if}
              </tr>
            </tbody>
          </table>
        </div>
      {/if}
    </section>
    {/if}

    {#if includedSales.length > 0 || openClaims > 0}
      <section class="sh-card ww-included" aria-labelledby="ww-included-title">
        <h2 id="ww-included-title" class="ww-h2">
          {$t('shop.sp.ww.included')} <span class="ww-muted">· {includedSales.length}</span>
        </h2>
        {#if includedSales.length > 0}
          <ul class="ww-chips">
            {#each includedSales as s (s.id)}
              <li class="sh-chip sh-chip-plain">
                {saleName(s)} <bdi>{fmtMoney(s.attributes.in)}</bdi>
                <span class="ww-muted">· {$nameOf(s.attributes.users_permissions_user?.data?.attributes) || ''}</span>
              </li>
            {/each}
          </ul>
        {/if}
        {#if openClaims > 0}
          <p class="ww-note">{$t('shop.sp.ww.openNote')}</p>
        {/if}
      </section>
    {/if}
  </div>

  <aside class="ww-side">
    <section class="ww-totals" aria-label={$t('shop.sp.ww.toSplit')}>
      <div class="sh-card-2 ww-tot ww-tot-gold">
        <span class="ww-muted">{$t('shop.sp.ww.toSplit')}</span>
        <strong class="ww-gold"><bdi>{fmtMoney(revach)}</bdi></strong>
      </div>
      <div class="sh-card-2 ww-tot">
        <span class="ww-muted">{$t('shop.sp.ww.heldByYou')}</span>
        <strong><bdi>{fmtMoney(myRow?.ihave ?? 0)}</bdi></strong>
      </div>
    </section>

    {#if hatzaa == true}
      <section class="ww-pending" aria-labelledby="ww-pending-title">
        <strong id="ww-pending-title">{$t('shop.sp.ww.pendingTitle')}</strong>
        <span>{votesLine}</span>
        <ul class="ww-voters">
          {#each ulist as u (u.uid)}
            {@const v = voteOf(u.uid)}
            <li>
              <span class="ww-av ww-av-sm" aria-hidden="true">{initialOf($nameOf(u))}</span>
              <span class="ww-grow">{$nameOf(u)}</span>
              <span class="sh-chip {v === 'yes' ? 'sh-chip-ok' : v === 'no' ? 'sh-chip-accent' : 'sh-chip-muted'}">
                {v === 'yes'
                  ? $t('mission.whowhat.inFavor')
                  : v === 'no'
                    ? $t('mission.whowhat.against')
                    : $t('shop.sp.ww.notYet')}
              </span>
            </li>
          {/each}
        </ul>
        <span class="ww-muted">{$t('shop.sp.ww.silence')}</span>
      </section>
    {/if}

    {#if siteShareProposed > 0 && !hatzaa}
      <section class="sh-card-2 ww-ss" aria-labelledby="ww-ss-title">
        <div class="ww-row ww-between">
          <strong id="ww-ss-title">{$t('mission.whowhat.mgmtService')}</strong>
          <bdi class="ww-strong ww-gold">{fmtMoney(siteShareFinal)}</bdi>
        </div>
        <p class="ww-note">
          {$t('shop.sp.ww.ssSub', {
            left: fmtMoney(revach - siteShareFinal),
            total: fmtMoney(revach),
            proposed: fmtMoney(siteShareProposed)
          })}
        </p>
        <div class="ww-opts" role="radiogroup" aria-labelledby="ww-ss-title">
          <label class="ww-opt">
            <input type="radio" name="siteShareDir" checked={siteShareDirection === 'as_is'} onchange={() => pickDirection('as_is')} />
            <span>{$t('shop.sp.ww.ssAsIs', { amount: fmtMoney(siteShareProposed) })}</span>
          </label>
          <label class="ww-opt">
            <input type="radio" name="siteShareDir" checked={siteShareDirection === 'more'} onchange={() => pickDirection('more')} />
            <span>{$t('mission.whowhat.giveMore')}</span>
          </label>
          <label class="ww-opt">
            <input type="radio" name="siteShareDir" checked={siteShareDirection === 'less'} onchange={() => pickDirection('less')} />
            <span>{$t('mission.whowhat.discountLess')}</span>
          </label>
        </div>
        {#if siteShareDirection !== 'as_is'}
          <div class="ww-adjust">
            <label class="sh-field">
              {$t('mission.whowhat.amount')}
              <input class="sh-input" type="number" min="0" step="0.01" bind:value={siteShareCustom} oninput={onSiteShareAmount} />
            </label>
            <label class="sh-field">
              {siteShareDirection === 'less' ? $t('mission.whowhat.reasonRequired') : $t('mission.whowhat.reasonOptional')}
              <input class="sh-input" type="text" bind:value={siteShareReason} placeholder={$t('mission.whowhat.whyPh')} />
            </label>
          </div>
        {/if}
      </section>
    {/if}

    {#if showCreatorSiteShare}
      <section class="ww-creator">
        {#key myId}
          <SiteShareDecision
            proposed={creatorProposed}
            basis={creatorShare}
            initial={null}
            busy={isLoading}
            onDecide={onCreatorDecide}
          />
        {/key}
        {#if creatorSSDecision}
          <p class="ww-note">
            {creatorSSDecision.decision === 'skipped'
              ? $t('shop.sp.ww.creatorSkipped')
              : $t('shop.sp.ww.creatorGives', { amount: fmtMoney(Number(creatorSSDecision.amount)) })}
          </p>
        {/if}
      </section>
    {/if}

    {#if splitSales.length > 0 && revach > 0 && !hatzaa && !coverFailed}
      <div class="ww-confirm">
        <button
          type="button"
          class="sh-btn sh-btn-primary sh-btn-lg ww-confirm-btn"
          onclick={ask}
          disabled={!ready || isLoading || isSuccess || already}
          aria-busy={isLoading}
        >
          {#if isLoading}<Spinner size="sm" />{/if}
          {isSuccess ? $t('shop.sp.ww.sent') : $t('mission.whowhat.confirmSplit')}
        </button>
        {#if isError}<p class="ww-err" role="alert">{$t('mission.whowhat.errorCreatingSplit')}</p>{/if}
      </div>
    {/if}
  </aside>
</div>

<style>
  .ww {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }
  /* Phone: one column, in the canvas order (totals, the vote, the change, the
     table, the sales, the site share, the button). Wider: table | side panel. */
  .ww-main,
  .ww-side {
    display: contents;
  }
  /* The moach layout centres everything; a calculation reads from the start. */
  .ww-main {
    text-align: start;
  }
  .ww-totals {
    order: 1;
  }
  .ww-pending {
    order: 2;
  }
  .ww-change,
  .ww-steps,
  .ww-wait {
    order: 3;
  }
  .ww-calc {
    order: 4;
  }
  .ww-included {
    order: 5;
  }
  .ww-ss {
    order: 6;
  }
  .ww-creator {
    order: 7;
  }
  .ww-confirm {
    order: 8;
  }
  .ww-muted {
    color: var(--sh-muted);
  }
  .ww-gold {
    color: var(--sh-gold);
  }
  .ww-strong {
    font-weight: 700;
  }
  .ww-grow {
    flex: 1 1 auto;
    min-width: 0;
  }
  .ww-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  .ww-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .ww-between {
    justify-content: space-between;
  }
  .ww-h2 {
    font-size: 15px;
    font-weight: 700;
  }
  .ww-note {
    font-size: 12px;
    line-height: 1.5;
  }
  :global([dir='rtl']) .ww-arrow {
    transform: scaleX(-1);
  }

  .ww-totals {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .ww-tot {
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    min-width: 0;
  }
  .ww-tot-gold {
    border-color: var(--sh-gold-line);
  }
  .ww-tot strong {
    font-family: var(--sh-display);
    font-size: 26px;
    line-height: 1.15;
    overflow-wrap: anywhere;
  }

  .ww-pending {
    border-radius: var(--sh-radius);
    border: 1px solid color-mix(in srgb, var(--sh-info-ink) 45%, transparent);
    background: var(--sh-info-tint);
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 13px;
  }
  .ww-pending > strong {
    font-size: 14px;
    color: var(--sh-info-ink);
  }
  .ww-voters {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .ww-voters li {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .ww-change {
    border-radius: var(--sh-radius);
    border: 1px solid var(--sh-warn-line);
    background: var(--sh-warn-tint);
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .ww-change p {
    color: var(--sh-ink);
    font-size: 13px;
  }
  .ww-changes {
    list-style: none;
    margin: 0;
    padding: 8px 10px;
    border-radius: var(--sh-radius-xs);
    background: var(--sh-card);
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 13px;
  }
  .ww-changes li {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
  }
  .ww-new {
    font-weight: 700;
  }

  .ww-calc {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }
  .ww-calc-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .ww-seg button {
    min-height: 36px;
    padding: 0 14px;
    font-size: 13px;
  }
  .ww-cards {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }
  .ww-card {
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }
  .ww-card-give {
    border-color: var(--sh-gold-line);
  }
  .ww-platform {
    border-style: dashed;
    border-color: var(--sh-gold-line);
  }
  .ww-card-head {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .ww-id {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-width: 0;
    font-size: 12px;
  }
  .ww-id strong {
    font-size: 16px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ww-av {
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    border-radius: 50%;
    border: 2px solid var(--sh-gold);
    color: var(--sh-gold);
    background: var(--sh-card);
    font-size: 16px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .ww-av-sm {
    width: 26px;
    height: 26px;
    font-size: 12px;
    border-width: 1px;
  }
  .ww-av-plat {
    background: var(--sh-gold);
    color: var(--sh-card);
    font-size: 13px;
  }
  .ww-bars {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .ww-bar {
    display: block;
    height: 6px;
    border-radius: 3px;
    background: var(--sh-line);
    overflow: hidden;
  }
  .ww-bar > span {
    display: block;
    height: 100%;
    border-radius: 3px;
  }
  .ww-bar-share {
    background: var(--sh-gold);
  }
  .ww-bar-hold {
    background: var(--sh-accent-ink);
  }
  .ww-rows {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 6px 10px;
    margin: 0;
    font-size: 13px;
  }
  .ww-rows dt {
    color: var(--sh-muted);
  }
  .ww-rows dd {
    margin: 0;
    font-weight: 600;
    text-align: end;
  }
  .ww-share {
    color: var(--sh-gold);
  }
  .ww-hold {
    color: var(--sh-accent-ink);
  }
  .ww-steps {
    padding: 14px;
  }
  .ww-hours {
    display: flex;
    flex-direction: column;
    gap: 10px;
    border-color: var(--sh-gold);
    font-size: 14px;
    line-height: 1.5;
  }
  .ww-wait {
    display: flex;
    justify-content: center;
    padding: 32px 0;
  }
  .ww-parts {
    font-size: 13px;
  }
  .ww-how {
    font-size: 13px;
  }
  .ww-how summary {
    cursor: pointer;
    padding: 4px 0;
    color: var(--sh-accent-ink);
    font-weight: 600;
  }
  .ww-how .ww-rows {
    padding-top: 6px;
  }
  .ww-transfers {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-top: 8px;
    border-top: 1px solid var(--sh-line);
    font-size: 12px;
  }
  .ww-transfer {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
  }
  .ww-transfer .ww-arrow {
    color: var(--sh-gold);
    flex-shrink: 0;
  }
  .ww-plat {
    color: var(--sh-gold);
  }

  .ww-table th[scope='row'] {
    background: var(--sh-card-2);
    white-space: nowrap;
  }
  .ww-table td {
    text-align: center;
  }
  .ww-th {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--sh-ink);
  }
  .ww-give {
    color: var(--sh-accent-ink);
    font-weight: 600;
  }
  .ww-get {
    color: var(--sh-ok-ink);
    font-weight: 600;
  }
  .ww-to {
    font-size: 12px;
  }
  .ww-to-line {
    display: block;
    white-space: nowrap;
  }
  .ww-plat-cell {
    background: color-mix(in srgb, var(--sh-gold) 8%, transparent);
    color: var(--sh-gold);
  }

  .ww-included {
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .ww-chips {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .ww-chips .sh-chip {
    white-space: normal;
    font-weight: 600;
  }

  .ww-ss {
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    font-size: 14px;
  }
  .ww-opts {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .ww-opt {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    padding: 0 12px;
    border-radius: var(--sh-radius-sm);
    border: 1px solid var(--sh-line);
    background: var(--sh-card);
    cursor: pointer;
  }
  .ww-opt:has(input:checked) {
    border-color: var(--sh-gold);
    background: color-mix(in srgb, var(--sh-gold) 10%, var(--sh-card));
  }
  .ww-opt input {
    accent-color: var(--sh-gold);
    width: 16px;
    height: 16px;
  }
  .ww-adjust {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  /* The per-member contribution prompt is shared with the heart; on this page
     it sits on the shop surfaces. */
  .ww-creator :global(.ssd) {
    background: var(--sh-card-2);
    border-color: var(--sh-line);
    color: var(--sh-ink);
  }
  .ww-creator :global(.ssd-title),
  .ww-creator :global(.ssd-amount) {
    color: var(--sh-gold);
  }
  .ww-creator :global(.ssd-sub),
  .ww-creator :global(.ssd-settled) {
    color: var(--sh-muted);
  }
  .ww-creator :global(.ssd-confirm) {
    background: var(--sh-accent);
    color: var(--sh-on-accent);
    border-color: transparent;
  }

  .ww-confirm {
    position: sticky;
    bottom: var(--foot-h, 0px);
    z-index: 4;
    margin: 0 -16px;
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
    background: color-mix(in srgb, var(--sh-card) 92%, transparent);
    backdrop-filter: blur(16px);
    border-top: 1px solid var(--sh-line);
  }
  .ww-confirm-btn {
    width: 100%;
  }
  .ww-err {
    margin-top: 6px;
    font-size: 12px;
    color: var(--sh-accent-ink);
    font-weight: 700;
  }

  @media (min-width: 640px) {
    .ww-cards {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  @media (min-width: 900px) {
    .ww {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 360px;
      align-items: start;
      gap: 20px;
    }
    .ww-main,
    .ww-side {
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-width: 0;
    }
    .ww-side {
      position: sticky;
      top: 16px;
    }
    .ww-confirm {
      position: static;
      margin: 0;
      padding: 0;
      background: none;
      backdrop-filter: none;
      border: 0;
    }
  }
</style>
