/** A hosted plugin's screens save and delete through here, then re-read what they show. */
import { invalidate } from '$app/navigation';
import { executeAction, type ActionResponse } from '$lib/client/actionClient';
import { hostedKey } from './scope';
import { MAX_SAVE } from './types';

const failed: ActionResponse = { success: false } as ActionResponse;

/** Saves in as many calls as it takes; stops at the first that fails. */
export async function saveRecords(
  projectId: string,
  pluginKey: string,
  records: readonly { kind: string; data: object }[],
  onProgress?: (done: number) => void
): Promise<ActionResponse> {
  let last = failed;
  for (let at = 0; at < records.length; at += MAX_SAVE) {
    const batch = records.slice(at, at + MAX_SAVE);
    last = await executeAction('saveHostedRecords', { projectId, pluginKey, records: batch }, { showErrorToast: false }).catch(() => failed);
    if (!last.success) break;
    onProgress?.(at + batch.length);
  }
  await invalidate(hostedKey(projectId, pluginKey));
  return last;
}

export async function deleteRecord(projectId: string, pluginKey: string, kind: string, recordId: string): Promise<ActionResponse> {
  const res = await executeAction('deleteHostedRecord', { projectId, pluginKey, kind, recordId }, { showErrorToast: false }).catch(() => failed);
  await invalidate(hostedKey(projectId, pluginKey));
  return res;
}
