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
