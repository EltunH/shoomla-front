import { useQuery } from '@tanstack/react-query';
import { lossReasonSchema } from '../schemas';
import type { LossReason, LossReasonFields } from '../types';
import { catalogApi, catalogKeys } from './catalogApi';

/** «Reyestr › İtki səbəbləri» (AN-210): the reasons of one orchard (P:7645-7648); no `farmId` = the merge (AN-5). */
export const lossReasonsSource = {
  segment: 'losses',
  api: catalogApi<LossReason, LossReasonFields>('/loss-reasons', lossReasonSchema),
} as const;

/**
 * The tree-loss reason list of an orchard (P:13606-13611): the same catalogue read as the tab, so a switch, rename,
 * delete or add there reaches it; a switched-off reason leaves it (one `active` per orchard row, owner Q210 a, planned).
 */
export function useLossReasonPickerQuery(farmId: string) {
  return useQuery({
    queryKey: catalogKeys.list(lossReasonsSource.segment, farmId),
    queryFn: ({ signal }) => lossReasonsSource.api.list(farmId, signal),
    select: (reasons) => reasons.filter((reason) => reason.active),
  });
}
