/**
 * Whether the report window is open, and whether something just went wrong.
 *
 * One of each for the page: an error message, an error screen, the bot and a menu all open
 * the same window, and the mark on the bot is the same whoever raised it.
 */
export type ReportKind = 'bug' | 'idea';

export const report = $state<{ open: ReportKind | 'menu' | null; trouble: boolean }>({
  open: null,
  /** Turns the bot's "?" into "!" until the bot is opened. */
  trouble: false
});

export function openReport(kind: ReportKind | 'menu' = 'menu'): void {
  report.open = kind;
}

export function closeReport(): void {
  report.open = null;
}

export function troubleHappened(): void {
  report.trouble = true;
}

export function troubleSeen(): void {
  report.trouble = false;
}
