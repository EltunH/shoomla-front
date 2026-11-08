import { useQuery } from '@tanstack/react-query';
import type { PartyType } from '../types';
import { partiesApi, partyKeys } from './partiesApi';

/** Active parties of a farm, for pickers in other modules. First page of up to 100 rows. */
export function usePartyPickerQuery(farmId: string, type: PartyType) {
  // Landowners by name, like the prototype's pickers (P:7676, gate R1 R2-1); the others in creation order.
  const filter = { type, q: '', ...(type === 'LANDOWNER' ? { sort: 'name' as const } : {}) };
  return useQuery({
    queryKey: [...partyKeys.list(farmId, filter), 'picker'],
    queryFn: ({ signal }) => partiesApi.list(farmId, filter, 1, signal, 100),
    select: (page) => page.items.filter((party) => party.active),
  });
}
