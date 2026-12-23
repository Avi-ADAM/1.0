/**
 * whereAmIWorkingTool — a coding agent says which repository it is working in,
 * and learns which of the user's rikmas that is, the user's missions there, and
 * what timer is running. It is the read half of "I see you are working on X,
 * I'm starting your timer": the start itself stays timerActionTool, announced
 * to the user before it happens.
 */
import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { sendToSer } from '../../lib/send/sendToSer.js';
import { getMcpContext } from '../../lib/server/mcpContext.js';
import { parseRepoRemote, repoFullName, rikmasForRepo } from '../../lib/github/repoRemote';
import { openSegmentStart } from './missionTimers';
import { taskAllowedByKey } from './agentTaskTools';

export const WHERE_AM_I_WORKING_DESCRIPTION =
  'Which of the user\'s rikmas a code repository belongs to, from its git remote ' +
  '(the output of `git remote get-url origin`, or a GitHub URL / "owner/name"). Returns those rikmas, the user\'s ' +
  'missions in progress in each (with whether a timer is running on it), and every timer the user has running ' +
  'anywhere. Call it at the start of coding work in a repository, then offer to start the timer: one mission -> ' +
  'say "starting your timer on <mission>" and call timerActionTool with that missionId; several -> ask which; a ' +
  'timer already running elsewhere -> say so first. No match means the repository is not linked to any of the ' +
  "user's rikmas: say so once and do not guess a mission.";

export const whereAmIWorkingTool = createTool({
  id: 'whereAmIWorkingTool',
  description: WHERE_AM_I_WORKING_DESCRIPTION,
  inputSchema: z.object({
    remote: z
      .string()
      .describe('The git remote URL of the working copy (git remote get-url origin), a GitHub URL, or "owner/name".')
  }),
  execute: async ({ remote }) => {
    const ctx = getMcpContext();
    if (!ctx?.userId || !ctx.fetchInstance) return { success: false, message: 'Not authenticated.' };
    const uid = String(ctx.userId);

    const repo = parseRepoRemote(remote);
    if (!repo) {
      return {
        success: false,
        message: 'That is not a GitHub repository address. Pass the output of `git remote get-url origin`.'
      };
    }

    const isSer = !ctx.isInternalBot;
    const keyProjects = ctx.isInternalBot ? undefined : ctx.keyProjects;
    try {
      const [found, mine]: any[] = await Promise.all([
        sendToSer(
          { uid, owner: repo.owner, name: repo.name, full: repoFullName(repo) },
          'agentRikmasForRepo', 0, 0, isSer, ctx.fetchInstance
        ),
        sendToSer({ id: uid }, '8getMissionsOnProgress', 0, 0, isSer, ctx.fetchInstance)
      ]);

      const connected = (found?.data?.projectRepos?.data ?? []).flatMap((r: any) => {
        const p = r.attributes?.project?.data;
        if (!p?.id) return [];
        return [{
          projectId: String(p.id),
          projectName: p.attributes?.projectName ?? '',
          owner: r.attributes?.owner ?? '',
          name: r.attributes?.name ?? ''
        }];
      });
      const linked = (found?.data?.projects?.data ?? []).map((p: any) => ({
        projectId: String(p.id),
        projectName: p.attributes?.projectName ?? '',
        githublink: p.attributes?.githublink ?? null
      }));
      const rikmas = rikmasForRepo(repo, connected, linked).filter((r) => taskAllowedByKey(r.projectId, keyProjects));

      const missions = (mine?.data?.usersPermissionsUser?.data?.attributes?.mesimabetahaliches?.data ?? []).map(
        (m: any) => {
          const timer = m.attributes?.activeTimer?.data;
          const running = !!timer?.attributes?.isActive;
          return {
            missionId: String(m.id),
            missionName: m.attributes?.name ?? '',
            projectId: m.attributes?.project?.data?.id != null ? String(m.attributes.project.data.id) : null,
            projectName: m.attributes?.project?.data?.attributes?.projectName ?? '',
            timerRunning: running,
            runningSince: running ? openSegmentStart(timer.attributes?.timers) ?? null : null
          };
        }
      );

      const runningTimers = missions
        .filter((m: any) => m.timerRunning && taskAllowedByKey(m.projectId, keyProjects))
        .map(({ missionId, missionName, projectId, projectName, runningSince }: any) => ({
          missionId, missionName, projectId, projectName, runningSince
        }));

      const out = rikmas.map((r) => ({
        ...r,
        missions: missions
          .filter((m: any) => m.projectId === r.projectId)
          .map(({ missionId, missionName, timerRunning, runningSince }: any) => ({
            missionId, missionName, timerRunning, runningSince
          }))
      }));

      return {
        success: true,
        repository: repoFullName(repo),
        rikmas: out,
        runningTimers,
        next: nextStep(out, runningTimers)
      };
    } catch (e: any) {
      console.error('[whereAmIWorkingTool]', e);
      return { success: false, message: 'Could not look the repository up right now. Try again shortly.' };
    }
  }
});

type Out = { projectName: string; missions: { missionId: string; missionName: string; timerRunning: boolean }[] }[];

/** One plain sentence on what to offer, so every agent says the same thing. */
export function nextStep(rikmas: Out, running: { missionId: string; missionName: string }[]): string {
  if (!rikmas.length) {
    return 'This repository is not linked to any of the user\'s rikmas. Say so once; a member can connect it on the rikma\'s code page or set its GitHub link.';
  }
  const all = rikmas.flatMap((r) => r.missions.map((m) => ({ ...m, projectName: r.projectName })));
  const here = all.find((m) => m.timerRunning);
  if (here) return `A timer is already running on "${here.missionName}" here. Nothing to start; offer to stop it when the work ends.`;
  const elsewhere = running.length ? ` A timer is running on "${running[0].missionName}" elsewhere - say so and ask before switching.` : '';
  if (!all.length) {
    return `The repository belongs to ${rikmas.map((r) => `"${r.projectName}"`).join(', ')}, but the user holds no mission in progress there, so there is no timer to start.${elsewhere}`;
  }
  if (all.length === 1) {
    if (running.length) {
      return `The user's mission here is "${all[0].missionName}" (missionId ${all[0].missionId}), but a timer is running on "${running[0].missionName}" elsewhere - ask whether to stop it and start this one.`;
    }
    return `Tell the user "starting your timer on ${all[0].missionName}" and call timerActionTool action start with missionId ${all[0].missionId}.`;
  }
  return `The user holds ${all.length} missions here - ask which one this work is for, then start its timer.${elsewhere}`;
}
