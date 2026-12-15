/**
 * The same record reads differently on the two lists (PLAN_GROWTH_AGENT.md §13):
 * to the platform team a business is someone to invite, to a rikma it is a
 * possible customer. The words and the address follow `rikmaId`; nothing else does.
 */

import { CUSTOMER_STAGES } from './customers';
import type { Stage } from './stages';

type RikmaId = string | null | undefined;

export function stageKey(stage: Stage, rikmaId: RikmaId): string {
  return rikmaId && CUSTOMER_STAGES.includes(stage) ? `growth.customers.stage.${stage}` : `growth.stage.${stage}`;
}

const CUSTOMER_ACTIVITY = ['outreachDrafted', 'outreachApproved'];

export function activityKey(kind: string, rikmaId: RikmaId): string {
  return rikmaId && CUSTOMER_ACTIVITY.includes(kind) ? `growth.customers.activity.${kind}` : `growth.activity.${kind}`;
}

export function prospectHref(id: string, rikmaId: RikmaId): string {
  return rikmaId ? `/moach/${rikmaId}/prospects/${id}` : `/growth/b/${id}`;
}
