/**
 * The realtime key of what a hosted plugin keeps in one rikma: written by its
 * save and delete actions, listened to by its screens.
 */
import { rtKey } from '$lib/realtime/scopes.js';

/** One id, so the scope stays `entity:id` like every other. */
export const hostedId = (projectId: string, plugin: string): string => `${projectId}-${plugin}`;
export const hostedKey = (projectId: string, plugin: string) => rtKey(`plugin:${hostedId(projectId, plugin)}`);
