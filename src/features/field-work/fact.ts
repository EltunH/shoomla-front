import type { TFunction } from 'i18next';
import { formatQuantity, formatWeight } from '@/shared/lib/format';
import type { WorkEntry } from './types';

/**
 * Weights follow the app-wide tons rule (owner OQ-15); other units keep their own quantity. The rule reads the unit's
 * stored text (`unit`, never a label: AU-fix), the quantity shows its label.
 */
const amount = (milli: number, unit: { text: string | null; label: string | null }) =>
  unit.text === 'kq' ? formatWeight(milli) : formatQuantity(milli, unit.label);

/**
 * The fact text the prototype writes on completion and cancel (P:15232-15233, P:15240, P:14825): «{qty}[ ({sort}
 * {qty}, …)][ · {note}][ · [materialsız: {reason}]]», the note alone without a quantity, «Ləğv: {reason}» when
 * cancelled, «—» otherwise. One text for the journal FAKT cell, its search and the detail «Axşam: fakt» (audit FW-02,
 * FW-03).
 */
/** The parts of a line the fact text reads (the mock's journal file reads its records through it too). */
type FactOf = Pick<
  WorkEntry,
  'status' | 'cancelReason' | 'note' | 'noMaterialReason' | 'actualMilli' | 'harvest' | 'names'
> & { imported?: boolean | undefined };

export function factText(
  entry: FactOf,
  unit: { text: string | null; label: string | null },
  varietyName: (varietyId: string, stored?: string | null) => string,
  t: TFunction,
): string {
  if (entry.status === 'CANCELLED') {
    return entry.cancelReason
      ? t('fieldWork.journal.cancelledFact', { reason: entry.cancelReason })
      : '—';
  }
  const isDone = entry.status === 'COMPLETED' || entry.status === 'PARTIAL';
  const note = [
    entry.note,
    entry.noMaterialReason &&
      t('fieldWork.journal.noMaterialFact', { reason: entry.noMaterialReason }),
  ]
    .filter(Boolean)
    .join(' · ');
  // An imported line with neither a quantity nor a note: «köhnə qeyd (import)» (P:9555, AN-201).
  if (entry.actualMilli === null && !note && entry.imported) return t('fieldWork.import.oldRecord');
  if (entry.actualMilli === null) return isDone && note ? note : '—';
  const split = entry.harvest.length
    ? ` (${entry.harvest.map((row) => `${varietyName(row.varietyId, entry.names[row.varietyId])} ${formatWeight(row.quantityGram)}`).join(', ')})`
    : '';
  return `${amount(entry.actualMilli, unit)}${split}${note ? ` · ${note}` : ''}`;
}

/**
 * Raw figures the prototype's text search also matches (P:11013 searches its raw «4000 kq»): the quantity and the split
 * in plain digits, and the text with no-break spaces as plain ones.
 */
export function factSearchText(
  entry: Pick<WorkEntry, 'actualMilli' | 'harvest'>,
  text: string,
): string {
  const raw = [
    entry.actualMilli !== null ? String(entry.actualMilli / 1000) : '',
    ...entry.harvest.map((row) => String(row.quantityGram / 1000)),
  ];
  // «—» is no fact: the prototype searches `w.actual || ''`, so an empty fact is never a hit (P:11013).
  return [text === '—' ? '' : text.replace(/\s+/g, ' '), ...raw].join(' ');
}
