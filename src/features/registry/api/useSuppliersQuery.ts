import { useQuery } from '@tanstack/react-query';
import { partiesApi, partyKeys } from './partiesApi';

const SUPPLIER_FILTER = { type: 'SUPPLIER', q: '' } as const;

/** Active suppliers of a farm, for pickers in other modules (materials purchase). First page of up to 100 rows. */
export function useSuppliersQuery(farmId: string) {
  return useQuery({
    queryKey: [...partyKeys.list(farmId, SUPPLIER_FILTER), 'picker'],
    queryFn: ({ signal }) => partiesApi.list(farmId, SUPPLIER_FILTER, 1, signal, 100),
    select: (page) => page.items.filter((party) => party.active),
  });
}
