import { queryOptions, useQuery } from '@tanstack/react-query';
import type { PartyType } from '../types';
import { partiesApi, partyKeys } from './partiesApi';

/**
 * Active parties of a farm, for pickers in other modules: every page of `active=true`, by name as the backend lists them
 * (openapi «Ordered by name»; the landowner pickers by name, P:7676, gate R1 R2-1; owner Q507 a).
 */
export function usePartyPickerQuery(farmId: string, type: PartyType) {
  return useQuery({
    queryKey: [...partyKeys.list(farmId, { type, q: '' }), 'picker'],
    queryFn: ({ signal }) => partiesApi.active(farmId, type, signal),
  });
}

/**
 * Every party of a farm, switched-off ones too, for records that name a party by id only (the opening balance rows,
 * owner Q514 a, AN-288) and the import's «another type» rule (owner Q542 b); under the lists key, so a party write
 * refreshes it.
 */
export const partyNamesQuery = (farmId: string) =>
  queryOptions({
    queryKey: [...partyKeys.lists(farmId), 'names'],
    queryFn: ({ signal }) => partiesApi.farmAll(farmId, signal),
  });

export function usePartyNamesQuery(farmId: string) {
  return useQuery(partyNamesQuery(farmId));
}
