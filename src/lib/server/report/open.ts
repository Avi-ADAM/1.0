/**
 * The switch of content reports (PLAN_REPORTS stage 3). Off until the terms were looked at by a
 * lawyer and 1.0b has the `content-report` table: nothing is offered, accepted or asked for.
 */
import { env } from '$env/dynamic/private';

export const contentReportsOpen = (): boolean => String(env.CONTENT_REPORTS ?? '').trim().toLowerCase() === 'on';
