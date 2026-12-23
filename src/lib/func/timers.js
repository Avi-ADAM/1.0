import { sendToSer } from './../send/sendToSer.js';
import { closeOpenIntervals } from '$lib/timers/intervals';
import { hoursOfMs } from '$lib/timers/precision';
import { serializeSaveLinks } from '$lib/timers/saveLinks';
const browser = typeof window !== 'undefined';

/**
 * Normalize an action result into the bare timer entity ({ id, attributes }).
 * The action endpoint returns the raw GraphQL `data` (e.g. { updateTimer: { data } }
 * or { createTimer: { data } }), but the timers store expects activeTimer.data to be
 * the entity itself. Without this, updateStore() would receive the wrong shape and
 * the live clock would read 0.
 */
function unwrapTimerResult(res) {
  if (!res) return res;
  return res.createTimer?.data ?? res.updateTimer?.data ?? res;
}

/**
 * Executes a timer action via the unified action system.
 * 
 * @param {string} actionType - 'timerStart', 'timerStop', or 'timerSave'
 * @param {Object} params - Action parameters
 * @param {Function} [fetchFn] - Optional fetch function
 * @param {{ timeoutMs?: number, via?: string, shown?: { hours?: unknown, perhour?: unknown } }} [options] - `timeoutMs` gives up on an answer
 *   that never comes, so the caller can show an error instead of a ⏳ that
 *   spins forever. Only for actions that are safe to retry. `via` names the
 *   channel of a server-side caller ($lib/consent/cosign COSIGN_VIAS). `shown` is
 *   the hours and value the member saw, for the signature on a save.
 * @returns {Promise<Object|null>} - The resulting data or null on failure
 */
async function executeTimerAction(actionType, params, fetchFn = null, options = {}) {
  // Only execute actions from browser context or if a fetch function is provided (server-side support)
  if (!browser && !fetchFn) return null;

  const controller = options.timeoutMs && typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeout = controller ? setTimeout(() => controller.abort(), options.timeoutMs) : null;

  try {
    const useFetch = fetchFn || fetch;

    // Tag the action with this tab's client id (browser only) so the originating
    // tab skips its own echo — the realtime change reads the header, the
    // notification's metadata the param. Server-side callers (Telegram bot) have
    // no clientId, so all browsers sync.
    const clientId = browser && typeof window !== 'undefined' ? /** @type {any} */ (window).__timerClientId : undefined;
    if (clientId) {
      params = { ...params, originClientId: clientId };
    }

    const bodyPayload = {
      actionKey: actionType,
      params
    };
    if (params.isSer) {
      bodyPayload.isSer = true;
      // Remove isSer from params to keep it clean if desired, or keep it.
      // Based on +server.ts structure, isSer is expected at root or we put it there.
    }
    // The channel a server-side caller acts through (telegram / mcp /
    // assistant): /api/action asks the member's device to co-sign the tick.
    if (!browser && options.via) {
      bodyPayload.via = options.via;
    }

    const response = await useFetch('/api/action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(clientId ? { 'x-client-id': String(clientId) } : {})
      },
      body: JSON.stringify(bodyPayload),
      ...(controller ? { signal: controller.signal } : {})
    });

    if (response.ok) {
      const result = await response.json();
      console.log(`[Timers] ${actionType} executed successfully`, result);
      // Timers post to /api/action themselves rather than through
      // actionClient.executeAction, so they miss its shadow-sign hook — wire
      // it here (A2 batch 2, time.tick). Fire-and-forget; never blocks the clock.
      if (browser) {
        import('$lib/client/shadowSignRegistry')
          .then(({ shadowSignForAction }) => shadowSignForAction(actionType, params, result.data, options.shown))
          .catch(() => {});
      }
      return result.data;
    } else {
      const errorText = await response.text();
      console.warn(`[Timers] Failed to execute ${actionType}:`, errorText);
      return null;
    }
  } catch (error) {
    console.error(`[Timers] Error executing ${actionType}:`, error);
    return null;
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

/**
 * Open a timer for hours typed in by hand: stopped and empty, created by the
 * server in one write (`timerStart` with `manual: true`). Retrying is safe — a
 * mission that already has an unsaved timer gets that one back.
 *
 * @returns {Promise<Object|null>} the timer entity, or null when it failed or timed out
 */
export async function createManualTimer(missionID, uId, pId, fetch, options = {}) {
  const res = await executeTimerAction(
    'timerStart',
    {
      missionId: String(missionID),
      projectId: String(pId),
      userId: String(uId),
      manual: true,
      isSer: false
    },
    fetch,
    { timeoutMs: options.timeoutMs ?? 20000 }
  );
  const timer = unwrapTimerResult(res);
  return timer?.id ? timer : null;
}

// Function to start (or resume) the timer for a mission
/**
 * Starts a timer for tracking activities
 * @param {Object} activeTimer - The active timer object to be started
 * @param {string} missionID - The ID of the mission associated with the timer
 * @param {string} uId - User ID
 * @param {string} pId - Project ID
 * @param {number|string} [timerId=0] - Optional timer ID, defaults to 0
 * @param {boolean} [isSer=false] - Flag indicating if this is a server operation
 * @param {typeof globalThis.fetch} fetch - Fetch function
 * @param {Object} [options={}] - Optional additional options; `via` names the
 *   channel of a server-side caller (telegram / mcp / assistant)
 * @returns {Promise<Object>} - The created or updated timer data
 */
export async function startTimer(activeTimer, missionID, uId, pId, fetch, timerId = 0, isSer = false, options) {
  console.log('Starting timer:', { missionID, timerId });
  
  const now = new Date().toISOString();
  const params = {
    missionId: missionID.toString(),
    projectId: pId.toString(),
    userId: uId.toString(),
    timerId: timerId.toString(),
    isActive: true,
    isSer: isSer 
  };

  const isSaved = activeTimer?.data?.attributes?.saved === true;
  const timerExists = !!activeTimer?.data;

  // Case 1: No active timer exists OR the existing one is already saved – create a new one
  if (timerId == 0 || timerId == '0' || !timerExists || isSaved) {
    console.log("[Timers] Creating new timer (either none exists or existing is saved)");
    params.timerId = '0'; // Ensure we tell the action to create a new one
    params.start = now;
    params.timers = [{ start: now }];
    params.totalHours = 0;
  } else if (!activeTimer.data.attributes.isActive) {
    // Case 2: Resume existing unsaved timer
    console.log("[Timers] Resuming existing unsaved timer:", timerId);
    const existing = (activeTimer.data.attributes.timers || []).map(t => ({ start: t.start, stop: t.stop }));

    // A paused timer should have nothing open, but `isActive` and the interval
    // list can disagree — a save, a clear or a lost stop turns the flag off
    // without closing what it started. Resuming on top of that would leave the
    // orphan open forever, and no later stop would ever reach it: stopTimer
    // used to close only the last interval. Close them here instead, at the
    // moment we know the member was not working.
    const { intervals: timers, closed } = closeOpenIntervals(existing, now);
    if (closed) {
      console.warn(`[Timers] closed ${closed} orphaned interval(s) before resuming timer ${timerId}`);
    }
    timers.push({ start: now });

    params.timers = timers;
    params.totalHours = calculateTotalHours(timers);
    params.newStart = now;
  } else {
    console.log("Timer is already active");
    return activeTimer.data;
  }

  return unwrapTimerResult(await executeTimerAction('timerStart', params, fetch, { via: options?.via }));
}

// Function to stop the timer
/**
 * Stops a timer for a mission
 * @param {Object} timer - The timer object to stop
 * @param {typeof globalThis.fetch} fetch - Fetch function
 * @param {boolean} [isSer=false] - Flag indicating if this is a server operation
 * @param {string} [projectId=''] - Project ID
 * @param {string} [userId=''] - User ID
 * @param {{ via?: string }} [options] - `via`: the channel of a server-side caller
 * @returns {Promise<Object>} - The updated timer data
 */
export async function stopTimer(timer, fetch, isSer = false, projectId = '', userId = '', options = {}) {
  console.log('Stopping timer:', timer?.id);
  if (!timer?.id) return timer;

  const now = new Date().toISOString();
  const existing = (timer.attributes?.timers || []).map(t => ({ start: t.start, stop: t.stop ?? null }));
  const { intervals, closed } = closeOpenIntervals(existing, now);

  // Idempotent on purpose. A stop that has already happened — a Telegram
  // update redelivered, a button pressed twice, a second tab — finds nothing
  // open and only has to make sure the flag and the total agree with the list.
  // The old shape ("only act while isActive, then add the last lap to
  // totalHours") could not be repeated safely: the counter grew by a lap that
  // the interval list had already recorded, which is how a timer whose
  // intervals sum to 49h came to store 68.
  if (!intervals.length) return timer;
  if (closed > 1) {
    console.warn(`[Timers] timer ${timer.id} had ${closed} open intervals — closing all of them`);
  }
  if (!closed && timer.attributes?.isActive !== true) return timer;

  const params = {
    timerId: timer.id.toString(),
    projectId: projectId.toString(),
    userId: userId.toString(),
    isActive: false,
    // Derived from the list, never nudged by a delta: the intervals are the
    // auditable record and the counter must not be able to drift away from them.
    totalHours: calculateTotalHours(intervals),
    timers: intervals,
    isSer: isSer
  };

  return unwrapTimerResult(await executeTimerAction('timerStop', params, fetch, { via: options?.via }));
}

/**
 * What an hour on this row of the timers store is worth: the value stamped on the
 * running timer, else the mission's — the server's own order ($lib/timers/rate).
 * undefined when the store does not know, so nobody signs a guessed price.
 * @param {any} row - a row of the timers store
 */
export function reportedRate(row) {
  const a = row?.attributes;
  return a?.activeTimer?.data?.attributes?.rate ?? a?.perhour ?? undefined;
}

/**
 * What an hour of one of my missions is worth today, from the timers store — for a
 * report that opens a timer of its own (a finished shift, a GitHub claim).
 * @param {any[] | null | undefined} rows
 * @param {unknown} missionId
 */
export function missionRate(rows, missionId) {
  return rows?.find?.((r) => String(r?.mId) === String(missionId))?.attributes?.perhour ?? undefined;
}

/**
 * Saves the timer and updates the mission with total hours
 * @param {Object} timer - The timer object (from store)
 * @param {string} missionID - Mission ID
 * @param {typeof globalThis.fetch} fetch - Fetch function
 * @param {boolean} [isSer=false] - Flag indicating if this is a server operation
 * @param {Array} [tasks=null] - Optional task IDs
 * @param {string} [projectId=''] - Project ID
 * @param {string} [userId=''] - User ID
 * @param {string} [saveText=''] - Short description of what was done in this timer
 * @param {{links?: string[], files?: (string|number)[]}} [evidence] - Links and
 *   already-uploaded file ids that back up the note. Omit the whole object to
 *   leave whatever is stored on the timer alone; pass an empty list to clear it.
 * @returns {Promise<Object>} - Results
 */
export async function saveTimer(timer, missionID, fetch, isSer = false, tasks = null, projectId = '', userId = '', saveText = '', evidence = undefined) {
  try {
    if (!timer || !missionID) {
      console.error("Missing parameters for saveTimer");
      return null;
    }

    const rawSegments = timer.attributes?.activeTimer?.data?.attributes?.timers || [];
    // Anything still open is closed here rather than dropped: an open interval
    // contributes nothing to calculateTotalHours, so a save that ignored it
    // would file fewer hours than the member worked — and leave the orphan
    // behind to inflate every month-aware view afterwards. The server repeats
    // this on its own copy (timerSave.ts); this keeps the number the member is
    // shown honest before they sign it.
    const timerSegments = closeOpenIntervals(rawSegments).intervals;

    // The intervals are the claim. `totalHours` used to win whenever it was
    // higher (Math.max), which meant a counter that had drifted upward — a lap
    // added twice by a repeated stop — was what went to approval: a timer worth
    // 49.36h asked the rikma to sign 68.23h. The list is what a member can see
    // and dispute, so the list decides.
    const totalHoursFromServer = timer.attributes?.activeTimer?.data?.attributes?.totalHours || 0;
    const sessionHours = calculateTotalHours(timerSegments);
    if (Math.abs(totalHoursFromServer - sessionHours) > 0.01) {
      console.warn('[saveTimer] stored totalHours disagrees with the intervals — filing the intervals:', {
        totalHoursFromServer,
        fromSegments: sessionHours
      });
    }

    const now = new Date();
    // Only the part of this session that belongs to the month in progress lands
    // on the counter — `howmanyhoursalready` is a month-less scalar that means
    // "this month so far". Hours worked in a month that has already turned are
    // filed by /api/monthi from the timers themselves, not from here.
    const sessionHoursThisMonth = hoursInMonth(timerSegments, now.getFullYear(), now.getMonth());

    const currentHoursAlready = timer.attributes?.howmanyhoursalready || 0;
    const newHowManyHours = currentHoursAlready + sessionHoursThisMonth;

    const params = {
      missionId: missionID.toString(),
      mId: missionID.toString(),
      timerId: timer.attributes?.activeTimer?.data?.id?.toString(),
      projectId: projectId.toString(),
      userId: userId.toString(),
      howmanyhoursalready: newHowManyHours,
      sessionHoursTotal: sessionHours,
      sessionHoursThisMonth,
      stname: "saved",
      x: 0,
      // Same rule as the links/files below: a caller that says nothing about
      // the acts must not wipe the ones already linked to this timer. The
      // dialog always hands over the list it is showing (an empty array is how
      // "I unlinked them all" sticks); the bot and the MCP agent pass null.
      ...(Array.isArray(tasks) ? { tasks: tasks.map((id) => id.toString()) } : {}),
      saveText: (saveText || '').trim(),
      // Only sent when the caller actually has an opinion — the server tells
      // "no field" (leave the timer's attachments alone) from "an empty field"
      // (the member removed them). The telegram/bot path sends neither.
      ...(evidence?.links ? { saveLinks: serializeSaveLinks(evidence.links) } : {}),
      ...(evidence?.files ? { saveFiles: evidence.files.map((id) => String(id)) } : {}),
      isSer: isSer
    };

    // Retry-safe since timerSave refuses a timer that is saved or still being
    // saved, so a save that never answers can be given up on.
    return await executeTimerAction('timerSave', params, fetch, {
      timeoutMs: 60000,
      shown: { hours: sessionHours, perhour: reportedRate(timer) }
    });
  } catch (error) {
    console.error("Error in saveTimer:", error);
    return null;
  }
}

/**
 * Calculates hours from timer intervals that fall within a specific month.
 * Segments crossing month boundaries are clipped to the month.
 * @param {Array} timers - Array of timer segments with start and stop
 * @param {number} year - Full year (e.g. 2026)
 * @param {number} month - 0-indexed month (0=Jan)
 * @returns {number} - Hours within that month
 */
export function hoursInMonth(timers, year, month) {
  if (!timers || !Array.isArray(timers) || timers.length === 0) return 0;
  const monthStart = new Date(year, month, 1).getTime();
  const monthEnd = new Date(year, month + 1, 1).getTime();
  let total = 0;
  for (const seg of timers) {
    if (!seg.start) continue;
    const start = new Date(seg.start).getTime();
    const stop = seg.stop ? new Date(seg.stop).getTime() : Date.now();
    const clampedStart = Math.max(start, monthStart);
    const clampedStop = Math.min(stop, monthEnd);
    if (clampedStop > clampedStart) {
      total += (clampedStop - clampedStart) / 1000 / 3600;
    }
  }
  return total;
}

/**
 * Calculates total hours from timer intervals
 * @param {Array} timers - Array of timer segments with start and stop
 * @returns {number} - Total hours
 */
export function calculateTotalHours(timers) {
  if (!timers || !Array.isArray(timers) || timers.length === 0) {
    return 0;
  }
  
  let totalMilliseconds = 0;
  for (const entry of timers) {
    if (entry.start && entry.stop) {
      const start = new Date(entry.start).getTime();
      const stop = new Date(entry.stop).getTime();
      if (!isNaN(start) && !isNaN(stop) && stop > start) {
        totalMilliseconds += (stop - start);
      }
    }
  }
  // Whole minutes, like the server's own count ($lib/timers/precision.ts).
  return hoursOfMs(totalMilliseconds);
}

/**
 * Updates a timer with specific parameters (tasks or segments)
 */
export async function updateTimer(timer, whatToUpdate, params = {}, fetch, projectId = '', userId = '') {
  if (!timer) return null;
  
  switch (whatToUpdate) {
    // Replace the whole interval list in one write — the path every edit,
    // delete and manual addition in the time editor takes.
    case 'intervals': {
      const timers = (params.intervals || []).map(t => ({
        start: t.start,
        stop: t.stop ?? null
      }));

      const updateParams = {
        timerId: timer.id.toString(),
        projectId: projectId.toString(),
        userId: userId.toString(),
        // Recomputed from the list rather than nudged by a delta. The old delta
        // arithmetic read `oldLap.stop`/`newLap.stop`, and a running interval
        // has none — `null` there made the subtraction NaN and wrote NaN over
        // the member's accumulated hours. calculateTotalHours simply skips a
        // segment that has no stop.
        totalHours: calculateTotalHours(timers),
        timers: timers,
        isSer: params.isSer
      };

      return unwrapTimerResult(await executeTimerAction('timerLogUpdate', updateParams, fetch));
    }

    case 'timers': {
      const { newLap, index } = params;
      const timers = (timer.attributes.timers || []).map((t, i) => {
        if (i === index) return { start: newLap.start, stop: newLap.stop ?? null };
        return { start: t.start, stop: t.stop ?? null };
      });

      return updateTimer(timer, 'intervals', { ...params, intervals: timers }, fetch, projectId, userId);
    }

    case 'tasks': {
      const paramsToUpdate = {
        timerId: timer.id.toString(),
        projectId: projectId.toString(),
        userId: userId.toString(),
        tasks: (params.selectedTaskIds || []).map(id => id.toString()),
        isSer: params.isSer
      };
      // Only send the note when the caller has one — an absent GraphQL variable
      // leaves the stored saveText alone, an empty string would wipe it.
      if (params.saveText) paramsToUpdate.saveText = params.saveText;
      // Links and files are the opposite: the dialog always hands over the full
      // list it is showing, so sending an empty one is how a removal sticks.
      if (params.saveLinks !== undefined) {
        paramsToUpdate.saveLinks = serializeSaveLinks(params.saveLinks);
      }
      if (params.saveFiles !== undefined) {
        paramsToUpdate.saveFiles = (params.saveFiles || []).map((id) => String(id));
      }

      return unwrapTimerResult(await executeTimerAction('timerLogUpdate', paramsToUpdate, fetch));
    }

    default:
      console.warn(`[Timers] Unknown update type: ${whatToUpdate}`);
      return null;
  }
}

/**
 * Clears a single interval from the timer
 */
export async function handleClearSingle(index, timer, fetch, isSer = false, projectId = '', userId = '') {
  let timers = [...(timer.attributes.activeTimer.data.attributes.timers || [])];
  timers.splice(index, 1);

  const timerData = timer.attributes?.activeTimer?.data || timer;
  // This write turns the timer off (`isActive: false`), so anything left open
  // must be closed with it — a surviving open interval on a stopped timer is
  // the orphan that no later stop would ever reach.
  const kept = closeOpenIntervals(
    timers.map(t => ({ start: t.start, stop: t.stop ?? null }))
  ).intervals;

  return unwrapTimerResult(await executeTimerAction('timerLogUpdate', {
    timerId: timerData.id.toString(),
    projectId: projectId.toString(),
    userId: userId.toString(),
    isActive: false,
    // Same reason as `updateTimer('intervals')`: subtracting the deleted
    // segment's duration turns into NaN the moment that segment is a running
    // one, and the running segment is exactly the one a member deletes.
    totalHours: calculateTotalHours(kept),
    timers: kept,
    isSer: isSer
  }, fetch));
}

/**
 * Clears all intervals from the timer
 */
export async function handleClearAll(timer, fetch, isSer = false, projectId = '', userId = '') {
  const timerData = timer.attributes?.activeTimer?.data || timer;
  return unwrapTimerResult(await executeTimerAction('timerLogUpdate', {
    timerId: timerData.id.toString(),
    projectId: projectId.toString(),
    userId: userId.toString(),
    isActive: false,
    totalHours: 0,
    timers: [],
    isSer: isSer
  }, fetch));
}

/**
 * Recalculates mission hours from historical timers. The write goes through
 * updateMissionTimerState (membership checked, the rikma's screens told) —
 * never straight through /api/send (PLAN_REALTIME_MIGRATION B9).
 */
export async function recalculateMissionHours(missionId, fetch, projectId) {
  try {
    const res = await sendToSer({ missionId }, '88GetMissionTimersForRecalc', null, null, false, fetch);
    const data = res?.data;

    if (!data || !data.timers) return null;

    const allTimers = data.timers.data;
    let totalSavedMilliseconds = 0;

    for (const t of allTimers) {
      const intervals = t.attributes.timers || [];
      for (const interval of intervals) {
        if (interval.start && interval.stop) {
          const start = new Date(interval.start).getTime();
          const stop = new Date(interval.stop).getTime();
          if (!isNaN(start) && !isNaN(stop) && stop > start) {
            totalSavedMilliseconds += (stop - start);
          }
        }
      }
    }

    const savedHours = totalSavedMilliseconds / 1000 / 60 / 60;

    if (data.mesimabetahalich?.data) {
      const saved = await executeTimerAction(
        'updateMissionTimerState',
        { mId: String(missionId), projectId: String(projectId ?? ''), hoursdon: savedHours },
        fetch
      );
      if (saved == null) return null;
    }

    return { savedHours, unsavedHours: 0, totalHours: savedHours };
  } catch (error) {
    console.error("Error recalculating mission hours:", error);
    return null;
  }
}
