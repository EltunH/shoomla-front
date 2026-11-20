import { formatQuantity } from '@/shared/lib/format';
import type { TFunction } from 'i18next';
import type { TaskType, WorkEntry } from './types';

// Irrigation water fact rules shared by the journal, the complete modal, the detail and the mock (AN-68). Display and
// joins only: the hours are the backend's integers.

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

/** «Su: Göl №1 · 4 saat» / «Su: göl yoxdur · 4 saat» (P:7739, hours only - Q26). */
export function waterLine(water: NonNullable<WorkEntry['water']>, t: TFunction) {
  const hours = formatQuantity(water.hoursMilli, null);
  return water.lakeName === null
    ? t('fieldWork.water.lineNoLake', { hours })
    : t('fieldWork.water.line', { lake: water.lakeName, hours });
}
