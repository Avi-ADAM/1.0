/**
 * A task → a GitHub issue (docs/inprogress/PLAN_AGENT_WORK.md, AW4).
 *
 *   taskIssueRepos    — the rikma's live connected repositories, to pick from.
 *   openIssueFromTask — open the issue on one of them and link the task to it.
 *
 * From then on PLAN_CODE_RIKMA's sync runs as for any issue labelled `1lev1`:
 * the task's "done" comments on it, and the PR that closes it offers the hours.
 *
 * Order matters: the issue is opened without the label, the task is given the
 * issue's id, and only then the label is added — so the webhook delivery that
 * follows finds the task (`tasksApiActByExternalId`) instead of opening a twin.
 */
import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { ActionError } from '../errors.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { githubIssueExternalId } from '$lib/github/refs.js';
import { issueFromTask, issueProblem } from '$lib/acts/issueFromTask';
import { taskOf } from '$lib/acts/agentTasks';
import { githubAppConfig } from '$lib/server/github/config.js';
import { addIssueLabels, createIssue } from '$lib/server/github/client.js';
import { ISSUE_TASK_LABEL } from '$lib/server/github/issues.js';
import { env } from '$env/dynamic/private';

// Not imported from `$lib/server/github/service.js`: that module imports
// `$lib/server/actions/index.js`, and this file is registered *by* that index —
// the cycle left `ActionService` undefined at load and every /api/action 500'd.
const adminToken = (): string => (env.ADMINMONTHER ?? '').replace(/\s+/g, '').replace(/^ADMINMONTHER=/, '');

type Strapi = { execute: (qid: string, vars: any, jwt?: any, fetchFn?: any) => Promise<any> };

interface LiveRepo {
  repoId: string;
  owner: string;
  name: string;
  installationId: string;
}

async function liveReposOf(strapi: Strapi, projectId: string, fetchFn: any): Promise<LiveRepo[]> {
  const res = await strapi.execute('githubProjectRepos', { pid: projectId }, adminToken(), fetchFn);
  return (res?.data?.projectRepos?.data ?? [])
    .map((r: any) => r?.attributes ?? {})
    .filter((a: any) => a.repoId && a.owner && a.name && a.installationId && (!a.status || a.status === 'active'))
    .map((a: any) => ({ repoId: String(a.repoId), owner: String(a.owner), name: String(a.name), installationId: String(a.installationId) }));
}

const taskIssueRepos: ActionExecutionHandler = async (params, context, { strapi }) => {
  const repos = githubAppConfig() ? await liveReposOf(strapi as Strapi, String(params.projectId), context.fetch) : [];
  return { projectId: String(params.projectId), repos: repos.map((r) => ({ repoId: r.repoId, repo: `${r.owner}/${r.name}` })) };
};

const openIssueFromTask: ActionExecutionHandler = async (params, context, { strapi }) => {
  const s = strapi as Strapi;
  const projectId = String(params.projectId);
  const cfg = githubAppConfig();
  if (!cfg) throw new ActionError('NOT_CONFIGURED', 'GitHub is not connected on this server.');

  const res = await s.execute('agentTaskById', { id: String(params.id) }, adminToken(), context.fetch);
  const task = taskOf(res?.data?.act?.data);
  if (!task) throw new ActionError('NOT_FOUND', 'No such task in this rikma.');
  const problem = issueProblem({ externalId: task.externalId, projectId: task.project?.id ?? null }, projectId);
  if (problem) throw new ActionError(task.externalId ? 'ALREADY_LINKED' : 'NOT_FOUND', problem);

  const repos = await liveReposOf(s, projectId, context.fetch);
  const repo = params.repoId ? repos.find((r) => r.repoId === String(params.repoId)) : repos.length === 1 ? repos[0] : undefined;
  if (!repo) {
    throw new ActionError(
      repos.length ? 'REPO_REQUIRED' : 'NO_REPO',
      repos.length ? 'Choose which connected repository the issue goes to.' : 'This rikma has no connected GitHub repository.'
    );
  }

  const url = `https://www.1lev1.com/moach/${projectId}/acts/${task.id}`;
  const issue = await createIssue(cfg, repo.installationId, repo, issueFromTask({ id: task.id, name: task.name, description: task.description, url }), context.fetch);
  const externalId = githubIssueExternalId(repo.repoId, issue.number);

  const linked = await s.execute('actSetExternalId', { id: task.id, externalId }, adminToken(), context.fetch);
  if (linked?.errors || !linked?.data?.updateAct?.data) {
    // The issue exists but the task does not know it: leave it unlabelled, so no twin is mirrored, and say so.
    throw new ActionError('LINK_FAILED', `Issue #${issue.number} was opened (${issue.url}) but could not be linked to the task.`);
  }
  let labelled = true;
  try {
    await addIssueLabels(cfg, repo.installationId, repo, issue.number, [ISSUE_TASK_LABEL], context.fetch);
  } catch (e) {
    labelled = false;
    console.warn('[openIssueFromTask] label not added:', (e as Error)?.message ?? e);
  }

  return { id: task.id, projectId, externalId, issueNumber: issue.number, issueUrl: issue.url, repo: `${repo.owner}/${repo.name}`, labelled };
};

const memberRules = [
  { type: 'jwt' as const, errorMessage: 'You must be logged in' },
  { type: 'projectMember' as const, config: { projectIdParam: 'projectId' }, errorMessage: 'Only members of the rikma do this' }
];

export const taskIssueActions: ActionConfig[] = [
  {
    key: 'taskIssueRepos',
    description: "The rikma's connected GitHub repositories a task can be opened as an issue in",
    graphqlOperation: taskIssueRepos,
    paramSchema: { projectId: { type: 'string', required: true, description: 'The rikma' } },
    access: ['user', 'serviceAdmin'],
    authRules: memberRules,
    updateStrategy: { type: 'none' }
  },
  {
    key: 'openIssueFromTask',
    description: 'Open a task as a GitHub issue in a connected repository, and link the two',
    graphqlOperation: openIssueFromTask,
    paramSchema: {
      id: { type: 'string', required: true, description: 'Act id' },
      projectId: { type: 'string', required: true, description: 'The rikma the act belongs to' },
      repoId: { type: 'string', required: false, description: 'GitHub repository id; may be left out when the rikma has one' }
    },
    access: ['user', 'serviceAdmin'],
    authRules: memberRules,
    updateStrategy: { type: 'none' },
    realtime: { scopes: (p) => scopeList([scope('project', p.projectId), scope('act', p.id)]) }
  }
];
