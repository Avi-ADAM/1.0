import { sendToSer } from '$lib/send/sendToSer.js';
import { get, writable } from 'svelte/store';
import { realtimeBus } from '$lib/realtime/bus.svelte';
import { uPic } from '$lib/stores/uPic.js';
import { t as translateStore } from '$lib/translations';
import { nameFieldsOf } from '$lib/translation/displayName.js';
  const baseUrl = import.meta.env.VITE_URL

const inFlightForumFetches = new Set();

export const username = writable("")
export const pendMisMes = writable({});
export const pendMasMes = writable({});
export const meAskMisMes = writable({})
export const askMisMes = writable({});
export const meAskMasMes = writable({});
export const askMasMes = writable({});
export const forum = writable({})
export const userProjects = writable([]);
export const nowId = writable(0)
export const nowChatId = writable(0)
export const isChatOpen = writable(false)
export const isChatLoading = writable(false);
/** What the opener already calls a conversation that has no mission or transfer to be named by. */
const dockTitles = new Map();
/**
 * Open one conversation in the floating chat panel, over whatever page the
 * member is on. The footer loads its messages when they are not here yet.
 * @param {string | number} id
 * @param {string} [title]
 */
export function openChatDock(id, title = '') {
  if (title) dockTitles.set(String(id), title);
  nowChatId.set(Number(id));
  isChatOpen.set(true);
}
export const newChat = writable({
  started:false,
  created: false,
  id: 0,
  md: { mbId:0, pid:0}
});
let forumUnsubscribe = null;

/**
 * Re-read the forums a chat message landed in. `createChatMessage` declares
 * `forum:<id>` to the forum's participants (PLAN_REALTIME_MIGRATION R6); after
 * the socket was down every forum is read again. Idempotent — both route-group
 * layouts call it, and a second call replaces the first subscription.
 */
export function listenForForumChanges(id) {
  forumUnsubscribe?.();
  forumUnsubscribe = realtimeBus.subscribe(['forum:*'], async (batch) => {
    if (batch.resync) {
      await initialForum(true, [], id);
      return;
    }
    const ids = new Set();
    for (const change of batch.changes) {
      for (const s of change.scopes) {
        const [entity, fid] = s.split(':');
        if (entity === 'forum' && fid) ids.add(fid);
      }
    }
    if (ids.size) await initialForum(false, [...ids], id);
  });
  return forumUnsubscribe;
}
export async function initialForum (all = false,ids = [],myId = 0){
  const idsToFetch = [];
  if (ids.length > 0) {
    const currentForums = get(forum);
    for (let i = 0; i < ids.length; i++) {
      const fid = String(ids[i]);
      if (inFlightForumFetches.has(fid)) continue;

      inFlightForumFetches.add(fid);
      idsToFetch.push(fid);

      if (fid in currentForums) {
        currentForums[fid].loading = true;
      } else {
        currentForums[fid] = { loading: true };
      }
    }
    if (idsToFetch.length > 0) {
      forum.set(currentForums);
    }
  }
  // Which whitelisted query to run, and with which variables. Raw GraphQL is
  // dev-only (/api/send answers 403 in production), so both branches go through
  // a qid — see '292initialForumAll' / '293initialForumByIds' in qids.js.
  /** @type {string} */
  let queId = '';
  /** @type {Record<string, any>} */
  let arg = {};
  if(all == true){
    if (!myId) {
      console.warn('[initialForum] Skipping: no valid user id');
      return;
    }
    isChatLoading.set(true)
    // idL is replaced server-side with the authenticated user's cookie id.
    queId = '292initialForumAll';
    arg = { idL: myId };
  }else if(all == false && idsToFetch.length >0){
    queId = '293initialForumByIds';
    arg = { fids: idsToFetch };
  }
         try {
           if (all === false && idsToFetch.length === 0) {
             return "ok";
           }

           if (all === false && idsToFetch.length > 0) {
             ids = idsToFetch;
           }
           // silent: this is a background chat fetch (it also runs from the
           // notification handler), so a 401 must not yank the user off the
           // page mid-session — the catch below already handles the failure.
           let res4 = await sendToSer(arg, queId, 0, 0, false, fetch, { silent: true });
            console.log(res4)
           if (res4.data != null) {
            console.log(res4.data,"res4")
            if(all == true){
              username.set(res4.data.usersPermissionsUser.data.attributes.username)

              // הזרמת תמונת הפרופיל של המשתמש לכל האפליקציה (לדוגמה הדר הקונסיירז')
              const myPic = res4.data.usersPermissionsUser.data.attributes.profilePic?.data?.attributes;
              if (myPic) {
                uPic.set(myPic.formats?.small?.url || myPic.formats?.thumbnail?.url || myPic.url);
              }

              // חילוץ רשימת הפרויקטים
              const projects = res4.data.usersPermissionsUser.data.attributes.projects_1s.data.map(project => ({
                id: project.id,
                projectName: project.attributes.projectName,
                profilePic: project.attributes.profilePic.data?.attributes?.formats?.thumbnail?.url ||
                           project.attributes.profilePic.data?.attributes?.url ||
                           null
              }));
              userProjects.set(projects);
              console.log(userProjects.subscribe((projects) => {
                console.log(projects);
              }))
              function extractForums(data) {
                let forums = [];
                const currentForums = get(forum);
                
                // Extract forums from projects (mesimabetahaliches)
                data.usersPermissionsUser.data.attributes.projects_1s.data.forEach(
                  (project) => {
                    if (project.attributes.forums.data.length > 0) {
                      project.attributes.forums.data.forEach(
                        (forumo) =>{
                          // רק אם יש mesimabetahaliches (לא haluka)
                          if (forumo.attributes.mesimabetahaliches?.data?.[0]) {
                            if (forumo.id in currentForums) {
                              currentForums[forumo.id].loading = true;
                              currentForums[forumo.id].md = {
                                pid:project.id,
                                projectName: project.attributes.projectName,
                                projectPic: project.attributes.profilePic.data?.attributes?.formats?.thumbnail
                                  ? project.attributes.profilePic.data.attributes.formats.thumbnail.url
                                  : project.attributes.profilePic.data?.attributes?.url,
                                mesimaName:
                                  forumo.attributes.mesimabetahaliches.data[0]
                                    .attributes.name
                              };
                            } else {
                              currentForums[forumo.id] = {
                                loading: true,
                                md: {
                                  pid: project.id,
                                  projectName: project.attributes.projectName,
                                  projectPic: project.attributes.profilePic.data
                                    ?.attributes?.formats?.thumbnail
                                    ? project.attributes.profilePic.data
                                        .attributes.formats.thumbnail.url
                                    : project.attributes.profilePic.data?.attributes?.url,
                                  mesimaName:
                                    forumo.attributes.mesimabetahaliches.data[0]
                                      .attributes.name
                                }
                              };
                            }
                            forums.push(forumo);
                          }
                        }
                      )
                    }
                  }
                );
                
                // Extract forums from halukas (received)
                if (data.usersPermissionsUser.data.attributes.halukasres?.data) {
                  data.usersPermissionsUser.data.attributes.halukasres.data.forEach(
                    (haluka) => {
                      if (haluka.attributes.forum?.data && haluka.attributes.project?.data) {
                        const forumo = haluka.attributes.forum.data;
                        const project = haluka.attributes.project.data;
                        const senderId = haluka.attributes.usersend.data.id;
                        const receiverId = haluka.attributes.userrecive.data.id;
                        
                        if (forumo.id in currentForums) {
                          currentForums[forumo.id].loading = true;
                          currentForums[forumo.id].md = {
                            pid: project.id,
                            projectName: project.attributes.projectName,
                            projectPic: project.attributes.profilePic.data?.attributes?.formats?.thumbnail
                              ? project.attributes.profilePic.data.attributes.formats.thumbnail.url
                              : project.attributes.profilePic.data?.attributes?.url,
                            halukId: haluka.id,
                            transferDetails: get(translateStore)('common.chat.receivingFrom', {
                              amount: haluka.attributes.amount,
                              name: haluka.attributes.usersend.data.attributes.username
                            }),
                            senderId: senderId,
                            receiverId: receiverId,
                            participants: [String(senderId), String(receiverId)]
                          };
                        } else {
                          currentForums[forumo.id] = {
                            loading: true,
                            md: {
                              pid: project.id,
                              projectName: project.attributes.projectName,
                              projectPic: project.attributes.profilePic.data?.attributes?.formats?.thumbnail
                                ? project.attributes.profilePic.data.attributes.formats.thumbnail.url
                                : project.attributes.profilePic.data?.attributes?.url,
                              halukId: haluka.id,
                              transferDetails: get(translateStore)('common.chat.receivingFrom', {
                                amount: haluka.attributes.amount,
                                name: haluka.attributes.usersend.data.attributes.username
                              }),
                              senderId: senderId,
                              receiverId: receiverId,
                              participants: [String(senderId), String(receiverId)]
                            }
                          };
                        }
                        forums.push(forumo);
                      }
                    }
                  );
                }
                
                // Extract forums from halukas (sent)
                if (data.usersPermissionsUser.data.attributes.halukasend?.data) {
                  data.usersPermissionsUser.data.attributes.halukasend.data.forEach(
                    (haluka) => {
                      if (haluka.attributes.forum?.data && haluka.attributes.project?.data) {
                        const forumo = haluka.attributes.forum.data;
                        const project = haluka.attributes.project.data;
                        const senderId = haluka.attributes.usersend.data.id;
                        // Nobody yet, on a partner rikma's share whose holder stepped back.
                        const receiverId = haluka.attributes.userrecive?.data?.id;
                        const receiverName =
                          haluka.attributes.userrecive?.data?.attributes?.username ??
                          haluka.attributes.recive_project?.data?.attributes?.projectName ??
                          '';
                        
                        if (forumo.id in currentForums) {
                          currentForums[forumo.id].loading = true;
                          currentForums[forumo.id].md = {
                            pid: project.id,
                            projectName: project.attributes.projectName,
                            projectPic: project.attributes.profilePic.data?.attributes?.formats?.thumbnail
                              ? project.attributes.profilePic.data.attributes.formats.thumbnail.url
                              : project.attributes.profilePic.data?.attributes?.url,
                            halukId: haluka.id,
                            transferDetails: get(translateStore)('common.chat.sendingTo', {
                              amount: haluka.attributes.amount,
                              name: receiverName
                            }),
                            senderId: senderId,
                            receiverId: receiverId,
                            participants: [String(senderId), String(receiverId)]
                          };
                        } else {
                          currentForums[forumo.id] = {
                            loading: true,
                            md: {
                              pid: project.id,
                              projectName: project.attributes.projectName,
                              projectPic: project.attributes.profilePic.data?.attributes?.formats?.thumbnail
                                ? project.attributes.profilePic.data.attributes.formats.thumbnail.url
                                : project.attributes.profilePic.data?.attributes?.url,
                              halukId: haluka.id,
                              transferDetails: get(translateStore)('common.chat.sendingTo', {
                                amount: haluka.attributes.amount,
                                name: receiverName
                              }),
                              senderId: senderId,
                              receiverId: receiverId,
                              participants: [String(senderId), String(receiverId)]
                            }
                          };
                        }
                        forums.push(forumo);
                      }
                    }
                  );
                }
                forum.set(currentForums);
                return forums;
              }

              // Usage:
              let arr = extractForums(res4.data)
             
               let arry = { forums:{data: arr}};
              forums(arry, myId, all);

            }else{
                forums(res4.data, myId, all);
            }
           } else {
             console.error(res4);
           }
         } catch (e) {
           console.error(e);

           if (all === false && idsToFetch.length > 0) {
             const currentForums = get(forum);
             for (const fid of idsToFetch) {
               if (currentForums?.[fid]) {
                 currentForums[fid].loading = false;
               }
             }
             forum.set(currentForums);
           }
         }

    if (all === false && idsToFetch.length > 0) {
      for (const fid of idsToFetch) {
        inFlightForumFetches.delete(fid);
      }
    }
    return "ok"
}

export function forums(dat, myId, all = false) {
  const currentForums = get(forum);
  const forumsList = dat?.forums?.data || [];
  const tr = get(translateStore);

  for (let t = 0; t < forumsList.length; t++) {
    const forumData = forumsList[t];
    const fid = String(forumData.id);
    const attrs = forumData.attributes || {};

    try {
      // 1. Prepare metadata from server response
      const project = attrs.project?.data;
      const projectPic = project?.attributes?.profilePic?.data?.attributes?.formats?.thumbnail?.url ||
        project?.attributes?.profilePic?.data?.attributes?.url;
      const mesimaName = attrs.mesimabetahaliches?.data?.[0]?.attributes?.name;
      const sheirutName = attrs.sheiruts?.data?.[0]?.attributes?.name;

      // Ensure the forum entry exists in our local copy
      if (!currentForums[fid]) {
        currentForums[fid] = { messages: [], loading: true };
      }
      
      // 2. Merge Metadata (don't overwrite existing fields if new ones are missing)
      if (!currentForums[fid].md) currentForums[fid].md = {};
      
      const md = currentForums[fid].md;
      if (project?.id) md.pid = project.id;
      if (project?.attributes?.projectName) md.projectName = project.attributes.projectName;
      if (projectPic) md.projectPic = projectPic;
      if (mesimaName) md.mesimaName = mesimaName;
      if (sheirutName) md.transferDetails = tr('common.chat.saleLabel', { name: sheirutName });

      // A bilateral sale-holder-consent chat: title it after the reported sale
      // (the linked saleClaim Decision's name, e.g. "product · 100₪") instead of
      // the generic "mission in progress" fallback.
      const saleClaimDec = (attrs.decisions?.data || []).find(
        (d) => d?.attributes?.kind === 'saleClaim'
      );
      if (saleClaimDec) {
        const dn = saleClaimDec.attributes?.decisionName || attrs.subject || '';
        md.title = dn
          ? tr('common.chat.saleReportNamed', { name: dn })
          : tr('common.chat.saleReport');
      }

      // The rikma's own conversation, a decision's, a process's: none of the above.
      if (!md.title && !md.mesimaName && !md.transferDetails && dockTitles.has(fid)) {
        md.title = dockTitles.get(fid);
      }

      // 3. Process Messages locally to avoid triggering store reactivity mid-loop
      const messagesData = attrs.messages?.data || [];
      currentForums[fid].messages = messagesData.map(msg => {
        const msgAttrs = msg.attributes || {};
        const msgUser = msgAttrs.users_permissions_user?.data;
        const userPic = msgUser?.attributes?.profilePic?.data?.attributes?.formats?.thumbnail?.url ||
                       msgUser?.attributes?.profilePic?.data?.attributes?.url ||
                       'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png';

        return {
          message: msgAttrs.content || '',
          what: true,
          pic: userPic,
          pending: false,
          sentByMe: String(msgUser?.id) === String(myId),
          timestamp: msgAttrs.when,
          messageId: msg.id,
          ...nameFieldsOf(msgUser?.attributes), username: msgUser?.attributes?.username || ''
        };
      });

      // 4. Force loading to false for this forum
      currentForums[fid].loading = false;

    } catch (e) {
      console.error(`Error processing forum ${fid}:`, e);
      if (currentForums[fid]) {
        currentForums[fid].loading = false;
      }
    }
  }

  // Final single store update
  forum.set({ ...currentForums });
  isChatLoading.set(false);
  return "ok";
}
export function addMes(
  why = '',
  id = 0,
  pending = true,
  sentByMe = true,
  pic = '',
  date = /** @type {number | Date} */ (Date.now()),
  messageId = 0,
  username = ""
) {
  console.log('📝 [addMes] Adding message to forum', { forumId: id, messageId, pending, sentByMe });
  let aarr = get(forum);
  
  // Ensure the forum entry exists
  if (!(id in aarr)) {
    aarr[id] = { messages: [] };
  }
  
  let arr = aarr[id].messages || [];
  
  arr.push({
    message: why,
    what: true,
    pic: pic,
    pending: pending,
    sentByMe: sentByMe,
    timestamp: date,
    messageId,
    username
  });
  
  // Create new references for reactivity
  aarr[id] = {
    ...aarr[id],
    messages: [...arr]
  };
  forum.set({ ...aarr });
  return;
}
export function updSend(
  id = 0,
  messageId = 0
) {
  console.log('🚀 [updSend] Marking message as sent', { forumId: id, messageId });
  let aarr = get(forum);
  let arr = aarr[id]?.messages ?? [];
  
  if (arr.length > 0) {
    // Create a new object for the last message to trigger reactivity
    const lastIndex = arr.length - 1;
    const updatedMessage = { 
      ...arr[lastIndex], 
      pending: false 
    };
    
    // Also update messageId if provided and not 0
    if (messageId) updatedMessage.messageId = messageId;
    
    // Update array with new message object
    arr[lastIndex] = updatedMessage;
    
    // Update store with deep fresh references
    aarr[id] = {
      ...aarr[id],
      messages: [...arr]
    };
    
    forum.set({ ...aarr });
  } else {
    console.warn('⚠️ [updSend] No messages found in forum to mark as sent', id);
  }
}
