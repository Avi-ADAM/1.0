/**
 * A stake-income note, in words. The note itself is a record for code
 * (`./income`); wherever a sale is shown, these are what people read.
 */
import { formatMoney } from '$lib/money/format';
import type { StakeIncomeNote } from './income';

type Translate = (key: string, vars?: Record<string, unknown>) => string;

/** "Share of the profits of <host>" — what the sale is, in place of a product. */
export const stakeIncomeLabel = (note: StakeIncomeNote, t: Translate): string =>
  note.fromName
    ? t('project.hamatanot.stakeIncome.label', { name: note.fromName })
    : t('project.hamatanot.stakeIncome.labelNameless');

/** What arrived, in the host's own currency — the sale's amount is the same money in this rikma's. */
export const stakePaid = (note: StakeIncomeNote, locale: string): string =>
  note.paid == null ? '—' : formatMoney(note.paid, (note.currency || 'ILS') as never, locale);

export const stakeIncomeReceived = (note: StakeIncomeNote, t: Translate, locale: string): string =>
  t('project.hamatanot.stakeIncome.received', { amount: stakePaid(note, locale) });
