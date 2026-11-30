import type { TFunction } from 'i18next';
import { unitShort } from './systemLabels';
import type { TaskTypeRow } from './types';

/**
 * «Vahid» of a task type (BW8b4 B4-1): the short label of its unit row (a system unit's in the UI language, owner Q449 a;
 * a user unit's own short), «müşahidə (kəmiyyətsiz)» for an observation task, «—» for a unit the list does not hold.
 */
export const taskUnitText = (task: Pick<TaskTypeRow, 'unitId' | 'unit'>, t: TFunction) =>
  task.unitId === null
    ? t('registry.catalog.tasks.observation')
    : task.unit
      ? unitShort(task.unit, t)
      : '—';

/** A typed hand norm (owner Q236 a): empty = null (clears); a number > 0 with «,» or «.» = × 1000; else undefined. */
export function normMilliOf(text: string): number | null | undefined {
  const typed = text.trim();
  if (typed === '') return null;
  if (!/^\d+(?:[.,]\d+)?$/.test(typed)) return undefined;
  const milli = Math.round(Number(typed.replace(',', '.')) * 1000);
  return milli > 0 ? milli : undefined;
}

/** The input's own text of a stored norm (BR-29 `normMilli`): the number with the decimal comma, no group marks. */
export const normTextOf = (normMilli: number | null | undefined) =>
  normMilli == null ? '' : String(normMilli / 1000).replace('.', ',');
