import { useQuery } from '@tanstack/react-query';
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
