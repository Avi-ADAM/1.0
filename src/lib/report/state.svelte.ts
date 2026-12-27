import type { ReportTarget } from './targets.js';

/**
 * Whether the report window is open, and whether something just went wrong.
 *
 * One of each for the page: an error message, an error screen, the bot and a menu all open
 * the same window, and the mark on the bot is the same whoever raised it.
 */
export type ReportKind = 'bug' | 'idea' | 'content';
export type PickedTarget = ReportTarget & { name: string };

export const report = $state<{
  open: ReportKind | 'menu' | null;
  /** Choosing on the page what a content report is about; the window is closed meanwhile. */
  picking: boolean;
  picked: PickedTarget | null;
  trouble: boolean;
}>({
  open: null,
  picking: false,
  picked: null,
  /** Turns the bot's "?" into "!" until the bot is opened. */
  trouble: false
});

export function openReport(kind: ReportKind | 'menu' = 'menu'): void {
  report.open = kind;
}

export function closeReport(): void {
  report.open = null;
}

/** On to the page, to point at it. `openReport` comes back with what was chosen. */
export function startPicking(): void {
  report.open = null;
  report.picking = true;
}

export function picked(target: PickedTarget | null): void {
  report.picking = false;
  report.picked = target;
  report.open = 'content';
}

export function stopPicking(): void {
  report.picking = false;
}

export function troubleHappened(): void {
  report.trouble = true;
}

export function troubleSeen(): void {
  report.trouble = false;
}
