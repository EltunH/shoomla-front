import { useQuery } from '@tanstack/react-query';
import { lossReasonSchema } from '../schemas';
import { lossReasonName, orderLossReasons } from '../systemLabels';
import type { LossReason, LossReasonFields } from '../types';
import { catalogApi, catalogKeys } from './catalogApi';

const api = catalogApi<LossReason, LossReasonFields>('/loss-reasons', lossReasonSchema);

/**
 * «Reyestr › İtki səbəbləri» (openapi `/v1/loss-reasons`, BW8b2): the reasons of one orchard (P:7645-7648), or the
 * «Bütün bağlar» merge (`farmId=all`, AN-5). The backend orders by the stored name; the tab and the picker show the
 * system rows first in the label map's order, then the orchard's own by creation (AN-202, Q202 a).
 */
export const lossReasonsSource = {
  segment: 'losses',
  name: lossReasonName,
  api: {
    ...api,
    list: async (farmId: string | null, signal?: AbortSignal) =>
      orderLossReasons(await api.list(farmId, signal)),
  },
} as const;

/**
 * The tree-loss reason list of an orchard (P:13606-13611): the same catalogue read as the tab, so a switch, rename,
 * delete or add there reaches it; a switched-off reason leaves it (one `active` per orchard row, owner Q210 a).
 */
export function useLossReasonPickerQuery(farmId: string) {
  return useQuery({
    queryKey: catalogKeys.list(lossReasonsSource.segment, farmId),
    queryFn: ({ signal }) => lossReasonsSource.api.list(farmId, signal),
    select: (reasons) => reasons.filter((reason) => reason.active),
  });
}

/**
 * Every loss reason of an orchard, switched-off ones too (the picker's request): a written tree loss names a system
 * reason by this row's label (BW8f1, D-f1), so the history does not depend on the stored text or the UI language.
 */
export function useLossReasonsQuery(farmId: string) {
  return useQuery({
    queryKey: catalogKeys.list(lossReasonsSource.segment, farmId),
    queryFn: ({ signal }) => lossReasonsSource.api.list(farmId, signal),
  });
}
