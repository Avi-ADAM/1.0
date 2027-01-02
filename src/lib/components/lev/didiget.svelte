<script>
  import { toast } from 'svelte-sonner';
  import DidigetCard from './cards/didigetCard.svelte';
  import AutoSplitNote from './AutoSplitNote.svelte';
  import { executeAction } from '$lib/client/actionClient';
  import { onMount, untrack } from 'svelte';

  import { lang } from '$lib/stores/lang.js';
  import { t } from '$lib/translations';
  import Lowbtni from '$lib/celim/lowbtn.svelte';
  //how to recive? discution or build in payments to add
  import { goto } from '$app/navigation';
  import { idPr } from '../../stores/idPr.js';
  import {
    nowChatId,
    isChatOpen,
    newChat,
    forum
  } from '../../stores/pendMisMes.js';
  import moment from 'moment';
  import Cards from './cards/haluka.svelte';
  /**
   * @typedef {Object} Props
   * @property {boolean} [modal]
   * @property {boolean} [isVisible]
   * @property {any} [shear]
   * @property {boolean} [low]
   * @property {string} [sendpropic]
   * @property {string} [sendname]
   * @property {string} [respropic]
   * @property {string} [resname]
   * @property {string | null} [toRikma] - The partner rikma this money goes to (PLAN_RIKMA_AS_PARTNER §1.3)
   * @property {boolean} [awaitsHolder] - None of its members has taken it on yet: nothing to send
   * @property {string} [projectId]
   * @property {string} [kind]
   * @property {string} [projectName]
   * @property {string} [src]
   * @property {string} [myid]
   * @property {number} [pendId]
   * @property {string} [chat]
   * @property {string} [amount]
   * @property {string} [send]
   * @property {string} [recive]
   * @property {boolean} [sendcon] - האם הנותן אישר שהעביר
   * @property {boolean} [confirmed] - האם המקבל אישר שקיבל
   * @property {string} [coinlapach]
   * @property {boolean} [already]
   * @property {any} [whyno]
   * @property {any} [hervachti]
   * @property {any} [created_at]
   * @property {any} [messege]
   * @property {any} [order]
   * @property {boolean} [cards]
   * @property {number | null} [forumId] - Forum ID for existing chat, null for new chat
   * @property {(payload: { ani: string, coinlapach: string }) => void} [onCoinLapach] - Callback for 'coinLapach' event
   * @property {(payload: { id: any }) => void} [onHover] - Callback for 'hover' event
   * @property {(payload: { id: any }) => void} [onProj] - Callback for 'proj' event
   * @property {() => void} [onModal] - Callback for 'modal' event
   */

  /** @type {Props} */
  let {
    modal = $bindable(false),
    isVisible = false,
    shear = [],
    low = false,
    sendpropic = '',
    sendname = '',
    respropic = '',
    resname = '',
    toRikma = null,
    awaitsHolder = false,
    projectId = '',
    kind = '',
    projectName = '',
    src = '',
    myid = '',
    pendId = 0,
    chat = '',
    amount = '',
    send = '',
    recive = '',
    sendcon = false,
    confirmed = false,
    coinlapach = '',
    already = $bindable(false),
    whyno = [],
    hervachti = [],
    created_at,
    messege = $bindable([]),
    order = messege.length,
    cards = false,
    forumId = null,
    onCoinLapach,
    onHover,
    onProj,
    onModal
  } = $props();
  let error1;
  function percentage(partialValue, totalValue) {
    return (100 * partialValue) / totalValue;
  }
  let ok;
  let nook;
  let tryo = $state('116%');
  let tryot = $state('-10.5%');
  let tryoti = $state('-5.25%');
  let nut;
  let noofusersOk = $state(sendcon == true ? 1 : 0);
  let noofusersNo = 0;

  let noofusersWaiting = $state(sendcon == true ? 1 : 2);
  function xyz() {
    ok = percentage(noofusersOk, 2);
    nook = percentage(noofusersNo, 2);
    nut = percentage(noofusersWaiting, 2);
    let ser = [];
    ser.push({
      perc: ok,
      color: '#7EE081'
    });

    if (nut > 0) {
      ser.push({
        perc: nut,
        color: '#0000cc'
      });
    }
    if (nook > 0) {
      ser.push({
        perc: nook,
        color: 'rgb(var(--no-pink-80037e, 128 3 126))'
      });
    }
    if (nut > 0 && nook > 0) {
      tryo = '129%';
      tryot = '-17%';
      tryoti = '-11.5%';
    }
    ser = ser;
    return ser;
  }

  let ser = $state(xyz());

  // The transfer clock (docs/inprogress/PLAN_MONEY_TRANSFER_CONSENT.md T2). Until the server says it is
  // on, `transfer` stays null and the card keeps its two old buttons.
  /** @type {any} */
  let transfer = $state(null);
  /** @type {string | null} */
  let transferCurrency = $state(null);
  let transferBusy = $state(false);
  let waiting = $state(untrack(() => awaitsHolder));

  onMount(async () => {
    if (!pendId || !projectId) return;
    try {
      const res = await executeAction('getTransfer', { halukaId: String(pendId), projectId: String(projectId) });
      if (res?.success && res.data?.enabled) {
        transfer = res.data.view;
        transferCurrency = res.data.currency ?? null;
      }
      // Someone may have taken it on since the heart was read.
      if (res?.success && typeof res.data?.awaitsHolder === 'boolean') waiting = res.data.awaitsHolder;
    } catch (e) {
      console.warn('[didiget] transfer state unavailable - keeping the old buttons', e);
    }
  });

  /** @param {string} act @param {{ amount?: number, evidence?: string[], dueAt?: string }} [input] */
  async function transferAct(act, input = {}) {
    if (transferBusy) return;
    transferBusy = true;
    try {
      const res = await executeAction('transferAct', {
        halukaId: String(pendId),
        projectId: String(projectId),
        act,
        ...input
      });
      if (res?.success && res.data?.view) {
        transfer = res.data.view;
        toast.success($t('lev.didiget.success'));
        // Nothing left for this side to do: the coin leaves the deck, as before.
        if (!res.data.view.acts?.length) coinLapach();
      } else {
        toast.warning($t('lev.cards.didiget.transfer.refused'));
      }
    } catch (e) {
      console.log(e);
      toast.warning($t('lev.cards.didiget.transfer.refused'));
    } finally {
      transferBusy = false;
    }
  }

  function coinLapach() {
    onCoinLapach?.({
      ani: 'vidu',
      coinlapach: coinlapach
    });
  }

  async function agree(alr) {
    console.log('agree called with alr:', alr, 'kind:', kind);
    if (alr == 'alr') {
      alert('soon');
    } else {
      already = true;
      noofusersOk += 1;
      noofusersWaiting -= 1;
      ser = xyz();

      try {
        const result = await executeAction('confirmHaluka', {
          halukaId: String(pendId),
          projectId: String(projectId),
          kind: kind === 'send' ? 'send' : 'receive',
        });
        if (result.success) {
          toast.success($t('lev.didiget.success'));
          coinLapach();
        } else {
          toast.warning($t('lev.didiget.error'));
        }
      } catch (e) {
        error1 = e;
        console.log(error1);
      }
    }
  }
  let pmcli = $state(0);

  function project(id) {
    pmcli += 1;
    if (pmcli >= 2) {
      idPr.set(id);
      goto('/moach');
    }
  }
  async function react() {
    // אם יש forumId קיים - פותחים את הצ'אט הקיים
    if (forumId) {
      // אם אין metadata לפורום, נוסיף אותו
      let tempF = $forum;
      if (!tempF[forumId] || !tempF[forumId].md) {
        tempF[forumId] = {
          loading: false,
          messages: tempF[forumId]?.messages || [],
          md: {
            pid: Number(projectId),
            mbId: 0,
            halukId: Number(pendId),
            projectName: projectName,
            projectPic: src,
            transferDetails: `${kind === 'send' ? $t('lev.cards.didiget.transferring') : $t('lev.cards.didiget.receiving')} ${amount}`,
            senderId: send,
            receiverId: recive,
            participants: [send, recive] // גם לפורום קיים
          }
        };
        forum.set(tempF);
      }
      nowChatId.set(forumId);
      isChatOpen.set(true);
    } else {
      // אם אין forumId - יוצרים צ'אט זמני
      newChat.set({
        started: true,
        created: false,
        id: 0,
        md: {
          mbId: 0, // אין mesimabetahalich, זה haluka
          pid: Number(projectId),
          halukId: Number(pendId),
          senderId: send,
          receiverId: recive,
          participants: [send, recive] // רשימת המשתתפים - רק הנותן והמקבל
        }
      });

      let tempF = $forum;
      tempF[-1] = {
        loading: false,
        messages: messege || [],
        md: {
          pid: Number(projectId),
          mbId: 0,
          halukId: Number(pendId),
          projectName: projectName,
          projectPic: src,
          transferDetails: `${kind === 'send' ? $t('lev.cards.didiget.transferring') : $t('lev.cards.didiget.receiving')} ${amount}`,
          senderId: send,
          receiverId: recive,
          participants: [send, recive]
        }
      };
      forum.set(tempF);
      nowChatId.set(-1);
      isChatOpen.set(true);
    }
  }
  const headline = $derived(
    kind == 'send' ? $t('lev.didiget.approveSend') : $t('lev.didiget.approveReceive')
  );

  function hover(id) {
    onHover?.({ id: id == '0' ? headline : id });
  }
  function hoverc(event) {
    onHover?.({ id: event.x == '0' ? headline : event.x });
  }

  function claf(event) {
    let o = event.alr;
    let d = event.y;
    console.log(o, d);
  }
</script>

<DidigetCard
  onAgree={(e) => agree(e.alr)}
  onTochat={react}
  onHover={hoverc}
  onProj={project}
  {isVisible}
  {already}
  {projectName}
  {src}
  {sendpropic}
  {sendname}
  {respropic}
  {resname}
  waitsForHolderOf={waiting ? (toRikma ?? '') : null}
  {projectId}
  {kind}
  amount={amount}
  {sendcon}
  {confirmed}
  {low}
  {transfer}
  {transferCurrency}
  {transferBusy}
  onTransferAct={transferAct}
/>
<AutoSplitNote />

<style>

  /* חיווי: אישור (✓ ירוק) */

  /* חיווי: ממתין (שעון כחול) */

  :global([data-svelte-dialog-overlay].overlay) {
    z-index: 100;
  }
  :global([data-svelte-dialog-content].content) {
    width: 80vw;
    z-index: 299;
  }
  :global([data-svelte-dialog-content].chat) {
    z-index: 1000;
    padding: 0px;
    margin: 0px;
    height: 70vh;
    aspect-ratio: 1/1.7;
    margin-top: 30vh;
    border-radius: 10%;
    overflow-y: auto;
  }
  :global([data-svelte-dialog-content].nego) {
    z-index: 1000;
    padding: 15px;
    margin: 0px;
    margin-inline-start: 25px;

    height: 70vh;
    width: fit-content;
    margin-top: 30vh;
    border-radius: 5%;
    overflow-y: auto;
    border-start-start-radius: 2%;
    border-end-start-radius: 2%;
  }
  :global([data-svelte-dialog-overlay].overlay) {
    z-index: 1000;
  }

  @media (min-width: 600px) {
    :global([data-svelte-dialog-content].chat) {
      overflow-y: auto;
      z-index: 1000;
      padding: 0px;
      margin: 0px;
      height: 80vh;
      margin-top: 20vh;
      border-radius: 5%;
    }
    :global([data-svelte-dialog-content].nego) {
      overflow-y: auto;
      z-index: 1000;
      padding: 15px;
      margin-inline-start: 25px;
      margin: 0px;
      margin-top: 20vh;
      height: 80vh;
      width: fit-content;
      border-radius: 5%;
      border-start-start-radius: 2%;
      border-end-start-radius: 2%;
    }
    :global([data-svelte-dialog-overlay].overlay) {
      z-index: 1000;
    }
  }
</style>
