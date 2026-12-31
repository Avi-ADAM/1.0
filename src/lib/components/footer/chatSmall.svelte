<script>
  import { t } from '$lib/translations';
  import ListSmall from '../forum/listSmall.svelte';
  import {
    forum,
    nowChatId,
    newChat,
    markForumRead
  } from '$lib/stores/pendMisMes.js';
  import Diun from '../lev/diun.svelte';
  import { lang } from '$lib/stores/lang';
  import { page } from '$app/state';
  import { createMessage } from '$lib/func/chat/createMessage.svelte';
  import { createForum } from '$lib/func/chat/createForum.svelte';
  import { toast } from 'svelte-sonner';
  import Spinner from '$lib/celim/Spinner.svelte';

  let unsubscribe;
  let messagesArray = $state(forumToArr());

  function subs() {
    unsubscribe = forum.subscribe((value) => {
      messagesArray = forumToArr();
    });
  }
  import { onDestroy } from 'svelte';
  import { meetingsData } from '$lib/stores/pgishot';
  /**
   * @typedef {Object} Props
   * @property {number} [chatId]
   * @property {any} [un]
   */

  /** @type {Props} */
  let { chatId = $bindable(0), un } = $props();

  onDestroy(() => {
    if (unsubscribe) {
      unsubscribe();
    }
  });
  subs();
  function forumToArr() {
    let joined = [$forum, $meetingsData];
    joined = Object.assign({}, ...joined);
    joined = joined;
    let messagesArray = Object.entries(joined)
      .filter(([key, value]) => value.hasOwnProperty('messages')) // Ensure the property exists
      .map(([key, value]) => {
        return {
          id: key,
          ...value
        };
      }) // Add the id property
      .sort((/** @type {any} */ a, /** @type {any} */ b) => {
        let lastMessageA = a.messages[a.messages.length - 1];
        let lastMessageB = b.messages[b.messages.length - 1];

        // Sort by timestamp or messageId
        return (
          new Date(lastMessageB?.timestamp).getTime() -
            new Date(lastMessageA?.timestamp).getTime() ||
          lastMessageB?.messageId - lastMessageA?.messageId
        );
      });
    return messagesArray;
  }
  let clicked = $state(false),
    ani = 'forum';
  async function afreact(e) {
    const m = e.why;
    if ($nowChatId != -1) {
      let c = await createMessage(
        $nowChatId,
        m,
        $forum[$nowChatId].md,
        un
      ).then((c) => (c = c));
      if (c == 'sucsses') {
        clicked = false;
        console.log(clicked);
        toast.success(`${$t('common.chat.sent')}`);
      } else {
        toast.warning(`${$t('common.chat.error')}`);
        clicked = false;
      }
    } else {
      console.log(m);
      // A transfer's chat (halukId) or a mission's — the action checks who may open it.
      const forumRes = await createForum($newChat.md.pid, $newChat.md.mbId, $newChat.md.halukId);
      if (forumRes != 'error') {
        const forumId = Number(forumRes);
        console.log($forum[forumId], '55');
        $forum[forumId] = $forum[-1];
        $forum[-1] = {
          started: false,
          created: true,
          id: forumId,
          md: { mbId: 0, pid: 0 }
        };
        markForumRead(forumId);
        $nowChatId = forumId;
        let c = await createMessage(forumId, m, $forum[forumId].md, un).then(
          (c) => (c = c)
        );
        if (c == 'sucsses') {
          clicked = false;
          console.log(clicked);
          toast.success(`${$t('common.chat.sent')}`);
        } else {
          toast.warning(`${$t('common.chat.error')}`);
          clicked = false;
        }
      } else {
        console.error('error');
        toast.warning(`${$t('common.chat.error')}`);
      }
    }
  }
</script>

{#if $nowChatId == 0}
  {#key messagesArray}
    <ListSmall bind:chatId chats={messagesArray} />
  {/key}
{:else if $forum[$nowChatId]?.md}
  {@const md = $forum[$nowChatId].md}
  <Diun
    dont={true}
    compact
    rikmaName={md.projectName || ''}
    onRect={afreact}
    smalldes={md.mesimaName || md.transferDetails || ''}
    nameChatPartner={md.title
      ? (typeof md.title === 'string' ? md.title : md.title[$lang] ?? md.title.en)
      : md.transferDetails
        ? $t('common.chat.moneyTransfer')
        : $t('common.chat.missionChat')}
    mypos={true}
    bind:clicked
    pendId={$nowChatId}
    rect={true}
    profilePicChatPartner={md.projectPic || '/favicon.ico'}
    {ani}
  />
{:else if $meetingsData[$nowChatId]}
  {@const meeting = $meetingsData[$nowChatId]}
  <Diun
    dont={true}
    compact
    rikmaName={meeting.attributes?.title || $t('common.chat.meetingFallback')}
    onRect={afreact}
    smalldes={meeting.attributes?.description || ''}
    nameChatPartner={$t('common.chat.meeting')}
    mypos={true}
    bind:clicked
    pendId={$nowChatId}
    rect={true}
    profilePicChatPartner={'/favicon.ico'}
    {ani}
  />
{:else}
  <div class="flex flex-col items-center justify-center gap-2 h-full py-10">
    <Spinner />
    <p class="text-sm text-gray-300">{$t('common.chat.loading')}</p>
  </div>
{/if}
