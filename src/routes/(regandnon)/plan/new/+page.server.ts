import type { PageServerLoad } from './$types';

export interface MyPlan {
  path: string;
  title: string;
  missing: { answers: number; hands: number; choice: boolean };
  ready: boolean;
  updatedAt: string | null;
}

/** /plan/new — the landing page of planning together, and the way back to the plans you have. */
export const load: PageServerLoad = async ({ locals, fetch }) => {
  let plans: MyPlan[] = [];
  if (locals.uid) {
    // The page works without the list; it is only a way back.
    const body = await fetch('/api/plan?mine=1').then((r) => r.json()).catch(() => null);
    plans = Array.isArray(body?.plans) ? body.plans : [];
  }
  return { plans, signedIn: !!locals.uid };
};
