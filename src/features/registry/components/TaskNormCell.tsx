import { useTranslation } from 'react-i18next';
import { ComingSoon } from '@/shared/ui';
import type { StatusMode, TaskTypeRow } from '../types';

/**
 * «Norma — adambaşı/gün» of a task row (P:9945-9956): an observation task has none; else «—» for every role. The hand
 * norm is not in the backend yet (AN-225, BR-29): nothing is shown or sent until it lands (owner Q494 a).
 */
export function TaskNormCell({ row }: { row: TaskTypeRow; mode: StatusMode }) {
  const { t } = useTranslation();
  if (row.unitId === null) return t('registry.catalog.tasks.norm.observation');
  return (
    // AN-225 (BR-29): the hand norm per orchard.
    <ComingSoon>
      <span>—</span>
    </ComingSoon>
  );
}
