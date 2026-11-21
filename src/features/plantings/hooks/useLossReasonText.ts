import { useTranslation } from 'react-i18next';
import { lossReasonName, useLossReasonsQuery } from '@/features/registry';
import type { LossRef } from '../types';

/**
 * The reason of a written loss (D-f1): a system reason by its `lossReasonId` row's label from `GET /v1/loss-reasons`
 * (every row, switched-off ones too), a user reason, an unknown id or none by the text it was written with.
 */
export function useLossReasonText(farmId: string) {
  const { t } = useTranslation();
  const reasons = useLossReasonsQuery(farmId);
  return (loss: Pick<LossRef, 'reason' | 'lossReasonId'>) => {
    const row = reasons.data?.find((item) => item.id === loss.lossReasonId);
    return row && row.systemKey !== null ? lossReasonName(row, t) : loss.reason;
  };
}
