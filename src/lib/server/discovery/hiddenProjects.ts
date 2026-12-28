import { isHeld } from './held.js';

/**
 * Project ids to exclude from the public discovery surfaces (rikma directory,
 * demand map, mission/resource/product listings). Used for test rikmas that
 * need to stay around for QA but shouldn't be visible to everyone.
 *
 * Add the numeric Strapi project id as a string, one per line.
 */
export const HIDDEN_PROJECT_IDS: string[] = [
  '45',
  '46',
  '51',
  '56',
  '55',
  '54',
  '63',
  '72',
  '80',
  '67',
  '43',
  '83',
  '84',
  '85',
  '82',
  '86',
  '81',
  '79',
  '88',
  '103', // Nas demo, Rikma B "Demo · Calm Coding Course" (docs/marketing/NAS_DEMO_DATA.md)
  // The public catalog review of 2026-12-06 (docs/inprogress/PLAN_CONVERSION_FUNNEL.md C0):
  // what a visitor clicking "view" found in the directory.
  '52', // "טסט ניהול משותף לבניין"
  '87', // "בדיקת שניים" — the two-member QA rikma; also the shop-starter E2E rikma, which calls with its key, not anonymously
  '91', // "(בדיקת QA)" concierge deal E2E
  '92', // concierge deal E2E ("הדגמה 1007")
  '96', // "מאפיית השכונה (הדגמה …)" — one per run of video-tutorials/flows/rikma-tour.json
  '97',
  '98',
  '99',
  '100',
  '101',
  '104', // Nas demo dry run and filmed copies, "Demo · Maya's …" (NAS_DEMO_DATA: archive after filming)
  '105',
  '106'
  // '123',
];

const hidden = new Set(HIDDEN_PROJECT_IDS.map(String));

/** On the list above, or held back after a report (PLAN_REPORTS §6.2). */
export function isHiddenProject(id: string | number | null | undefined): boolean {
  return id !== null && id !== undefined && (hidden.has(String(id)) || isHeld('project', id));
}
