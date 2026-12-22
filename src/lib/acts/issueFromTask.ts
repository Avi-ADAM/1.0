/**
 * A task → a GitHub issue (docs/inprogress/PLAN_AGENT_WORK.md, AW4): the reverse of
 * PLAN_CODE_RIKMA S3. Pure: what the issue says.
 *
 * The issue carries the member's own words and a link back to the task, which
 * stays the place where the rikma decides. Written in English around those
 * words: a repository's language is its contributors', not the reader's.
 */

import { parseBug } from './bugReport';

export const ISSUE_TITLE_MAX = 250;
export const ISSUE_BODY_MAX = 60_000;

export function issueFromTask(task: { id: string; name: string; description: string; url: string }): { title: string; body: string } {
  const title = (task.name.trim() || `Task ${task.id}`).slice(0, ISSUE_TITLE_MAX);
  const bug = parseBug(task.description);
  const parts: string[] = [];
  if (bug) {
    if (bug.happened) parts.push(`**What happened**\n\n${bug.happened}`);
    if (bug.expected) parts.push(`**What should have happened**\n\n${bug.expected}`);
    if (bug.where) parts.push(`**Where**\n\n${bug.where}`);
  } else if (task.description.trim()) {
    parts.push(task.description.trim());
  }
  parts.push(`---\nOpened from [task #${task.id}](${task.url}) of its rikma on 1lev1. Work and hours on it are agreed there.`);
  return { title, body: parts.join('\n\n').slice(0, ISSUE_BODY_MAX) };
}

/** Why the task cannot become an issue, or null when it can. */
export function issueProblem(task: { externalId: string | null; projectId: string | null }, projectId: string): string | null {
  if (task.projectId !== projectId) return 'No such task in this rikma.';
  if (task.externalId) return 'This task is already linked to an issue or another system.';
  return null;
}
