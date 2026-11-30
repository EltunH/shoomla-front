import { formatQuantity } from '@/shared/lib/format';
import type { TFunction } from 'i18next';
import type { TaskType, WorkEntry } from './types';

// Irrigation water fact rules shared by the journal, the complete modal, the detail and the mock (AN-68). Display and
// joins only: the hours are the backend's integers.

/** The hours a water fact may carry, in thousandths (openapi `waterHoursMilli` maximum: 24 h). */
export const WATER_HOURS_MAX_MILLI = 24_000;

/**
 * Irrigation work (group IRRIGATION: Suvarma, fertigation) that is neither an observation nor cancelled carries a
 * water fact (P:7738, P:14750).
 */
export function needsWaterFact(
  entry: Pick<WorkEntry, 'status'>,
  taskType: Pick<TaskType, 'group' | 'unit'> | undefined,
) {
  return entry.status !== 'CANCELLED' && taskType?.group === 'IRRIGATION' && taskType.unit !== null;
}

/** The fact is due once the line is done (P:10887, P:15121). */
export const isDone = (entry: Pick<WorkEntry, 'status'>) =>
  entry.status === 'COMPLETED' || entry.status === 'PARTIAL';

/**
 * «Su: Göl №1 · 4 saat» / «Su: göl yoxdur · 4 saat» (P:7739, hours only - Q26). `lakeName`: the lake joined by id from
 * `GET /v1/lakes` (archived ones listed); unknown «—».
 */
export function waterLine(
  water: NonNullable<WorkEntry['water']>,
  lakeName: string | undefined,
  t: TFunction,
) {
  const hours = formatQuantity(water.hoursMilli, null);
  return water.lakeId === null
    ? t('fieldWork.water.lineNoLake', { hours })
    : t('fieldWork.water.line', { lake: lakeName ?? '—', hours });
}
