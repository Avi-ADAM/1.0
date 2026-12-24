/**
 * A wish's `ai_meta` as it is right now. It is one JSON column that several writers
 * share (matches, outside offers, the plan's mark), and each of them works for seconds
 * between reading the wish and writing back. Read again just before the write, so what
 * another one saved meanwhile is not erased.
 */

import type { ActionContext } from '../actions/types.js';

export async function freshAiMeta(
  strapi: { execute: (qid: string, vars: Record<string, any>, jwt?: string, fetch?: any) => Promise<any> },
  ratsonId: string,
  context: Pick<ActionContext, 'jwt' | 'fetch'>,
  before: unknown
): Promise<Record<string, any>> {
  const res = await strapi.execute('105queryRatsonWithProposals', { id: String(ratsonId) }, context.jwt, context.fetch).catch(() => null);
  const attrs = res?.data?.ratson?.data?.attributes;
  const now = attrs ? attrs.ai_meta : before;
  return now && typeof now === 'object' ? now : {};
}
